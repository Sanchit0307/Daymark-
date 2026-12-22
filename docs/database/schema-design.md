# Daymark — PostgreSQL Database Schema Design (Phase 9.3)

> **Status:** Design draft only. No live database, Supabase project, migration script, or authentication flow has been created.  
> **Companion DDL:** [schema.sql](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql) (generic PostgreSQL 15+) and [supabase-rls.sql](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql) (separate Supabase Auth & RLS migration)

## 1. Architecture Overview

The schema translates Daymark's current `localStorage` models and [repository contracts](file:///c:/Users/sanch/Daymark-/src/repositories/contracts.js) into a normalized, workspace-scoped PostgreSQL design suitable for **personal-first** usage today and optional **multi-user workspaces** in the future.

```mermaid
erDiagram
    workspaces ||--o{ knowledge_entries : owns
    workspaces ||--o{ learning_paths : owns
    workspaces ||--o{ learning_topics : owns
    workspaces ||--o{ projects : owns
    workspaces ||--o{ project_objectives : owns

    learning_paths ||--o{ learning_topics : contains
    projects ||--o{ project_objectives : contains

    learning_topics ||--o{ topic_knowledge_links : links
    knowledge_entries ||--o{ topic_knowledge_links : referenced_by

    projects ||--o{ project_knowledge_links : links
    knowledge_entries ||--o{ project_knowledge_links : referenced_by

    projects ||--o{ project_learning_path_links : links
    learning_paths ||--o{ project_learning_path_links : referenced_by
```

**Design goals:**
- Single source of truth for derived progress/status (`learning_path_progress` and `project_objective_progress` views).
- Hard **database-level** same-workspace isolation via composite foreign keys `(workspace_id, id)`.
- Zero data loss when importing existing `daymark-backup` v1 exports (original IDs, timestamps, and links preserved).
- Explicit `ON DELETE CASCADE` rules so deletions never leave dangling references.

---

## 2. Table Definitions & Relationships

| # | Table | Purpose | Primary Key | Key Foreign Keys |
| --- | --- | --- | --- | --- |
| 1 | `workspaces` | Ownership & tenant boundary | `id` | `owner_id` (nullable `UUID`, future FK → `auth.users`) |
| 2 | `knowledge_entries` | Notes, concepts, resources, code snippets | `id` | `(workspace_id)` → `workspaces` |
| 3 | `learning_paths` | Study roadmaps (no persisted status/progress) | `id` | `(workspace_id)` → `workspaces` |
| 4 | `learning_topics` | Ordered topics inside a learning path | `id` | `(workspace_id, learning_path_id)` → `learning_paths` |
| 5 | `projects` | Personal development projects | `id` | `(workspace_id)` → `workspaces` |
| 6 | `project_objectives` | Ordered checklist objectives per project | `id` | `(workspace_id, project_id)` → `projects` |
| 7 | `topic_knowledge_links` | Many-to-many: topics ↔ knowledge entries | `(workspace_id, topic_id, entry_id)` | Composite FKs to `learning_topics` & `knowledge_entries` |
| 8 | `project_knowledge_links` | Many-to-many: projects ↔ knowledge entries | `(workspace_id, project_id, entry_id)` | Composite FKs to `projects` & `knowledge_entries` |
| 9 | `project_learning_path_links` | Many-to-many: projects ↔ learning paths | `(workspace_id, project_id, learning_path_id)` | Composite FKs to `projects` & `learning_paths` |

### Note on Preferences (`daymark:preferences`)
Theme preference (`light` | `dark` | `system`) is intentionally **not** one of the nine domain tables. It remains a browser/device preference in `localStorage` for now; if multi-device sync is later added with authentication, it fits naturally in a future `user_preferences` table keyed by `user_id`.

---

## 3. Knowledge Vault: Nullable Columns vs. JSONB Metadata

**Selected approach:** **Nullable typed columns with conditional `CHECK` constraints** on a single `knowledge_entries` table.

| Criterion | Nullable Typed Columns (Chosen) | JSONB Metadata Column |
| --- | --- | --- |
| Type & enum safety | Strong (`CHECK` constraints enforce URL regex, `resource_type`, `language`, non-empty `code`) | Weak unless validated with complex JSON Schema triggers |
| Query clarity | Simple SQL (`WHERE resource_type = 'documentation'`, `WHERE language = 'javascript'`) | Requires JSON path operators (`metadata->>'language'`) |
| Preventing invalid combos | Explicit mutual-exclusion checks (`url` is `NULL` when `type <> 'resource'`) | Harder to enforce cleanly |
| Adding new entry types | Requires `ALTER TABLE` to add nullable columns | Zero DDL change |

Daymark has a small, stable set of 4 entry types (`note`, `concept`, `resource`, `snippet`). Strict database invariants and clean querying outweigh schema-free flexibility.

`tags` and `related_topics` use PostgreSQL `TEXT[]` arrays (matching the current app model cleanly without introducing premature tag join tables).

---

## 4. Learning Hub: Derived Progress & Status

In `localStorage`, `learningHubStorage.js` persists `path.status` alongside recomputing it inside `enrichLearningPaths()`. In PostgreSQL, **storing derived `status` or `completion_percentage` creates a dual source of truth** that can drift if a topic is updated via SQL or a concurrent request.

Therefore:
- `learning_paths` omits both `status` and `completion_percentage`.
- View **`learning_path_progress`** computes both dynamically from `learning_topics`:
  - `total_topics = COUNT(lt.id)`
  - `completed_topics = COUNT(lt.id) FILTER (WHERE lt.status = 'completed')`
  - `in_progress_topics = COUNT(lt.id) FILTER (WHERE lt.status = 'in-progress')`
  - `not_started_topics = COUNT(lt.id) FILTER (WHERE lt.status = 'not-started')`
  - `completion_percentage`: `0` when `total_topics = 0`, otherwise `ROUND((completed / total) * 100)::integer` (matches `Math.round((completed / total) * 100)` in `learningHubUtils.js`).
  - `derived_status`:
    - `total_topics = 0` → `'not-started'`
    - `completed_topics = total_topics` → `'completed'`
    - `completed_topics > 0 OR in_progress_topics > 0` → `'in-progress'`
    - otherwise → `'not-started'`
- View **`project_objective_progress`** similarly computes `total_objectives`, `completed_objectives`, and `completion_percentage` from `project_objectives`.
- Both views declare `WITH (security_invoker = true)` (PostgreSQL 15+) so Row Level Security policies on the underlying tables are enforced for the querying user rather than bypassed by the view owner.

---

## 5. Identifier Strategy: `TEXT` vs. `UUID`

**Selected approach:** `TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text` (with `CHECK (length(btrim(id)) > 0)`).

Existing Daymark records may contain:
- Standard UUID strings (when `crypto.randomUUID()` is available), **or**
- Prefixed fallback IDs (`kv-...`, `lp-...`, `tp-...`, `prj-...`, `obj-...`), plus `'local'` for the default workspace context.

| Option | Pros | Cons |
| --- | --- | --- |
| **`TEXT` PK (Chosen)** | Zero ID rewriting during migration; preserves original backup IDs & URLs; supports `'local'` and UUID strings simultaneously | Slightly larger index keys than 16-byte native `UUID` (negligible at personal/workspace scale) |
| Native `UUID` PK | Compact 16-byte key, strict format validation | Breaks direct migration of legacy `kv-...` / `lp-...` fallback IDs; requires an `oldId → newUuid` remap table during import |

New rows created without an explicit ID still receive standard UUID strings from `gen_random_uuid()::text`.

---

## 6. Workspace Ownership & Composite Foreign Keys

### Ownership lifecycle
- In the **generic PostgreSQL schema** ([schema.sql](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql)), `workspaces.owner_id` remains **nullable `UUID`** so the schema executes cleanly on a standalone PostgreSQL 15+ instance without Supabase's `auth.users` table.
- **Authenticated cloud requirement:** Every workspace exposed through an authenticated Supabase application **must** have a valid, non-null `owner_id` referencing `auth.users(id)`. [supabase-rls.sql](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql) enforces `ALTER TABLE workspaces ALTER COLUMN owner_id SET NOT NULL` and attaches the FK before enabling RLS. Any pre-existing rows with `owner_id IS NULL` must be backfilled or removed first.
- **Mapping the existing `'local'` workspace during migration:** Local-only records currently run under `{ workspaceId: 'local' }` (not stored on individual records). When migrating into an authenticated cloud account:
  1. Resolve or provision the user's target cloud workspace row with a real owner (`owner_id = auth.uid()`) and a globally unique workspace `id` (never share a single literal `'local'` PK across multiple authenticated users!).
  2. Bind every imported Knowledge Vault entry, learning path, topic, project, objective, and link row to that target cloud `workspace_id`.
  3. Preserve record-level IDs (`id`), timestamps, and internal/cross-module links inside that workspace.

### Same-workspace integrity via composite foreign keys
Every primary domain table carries `workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE` and exposes `UNIQUE (workspace_id, id)`.

All parent-child and many-to-many tables enforce **composite foreign keys** referencing `(workspace_id, id)`:
- `learning_topics` → `learning_paths(workspace_id, id)`
- `project_objectives` → `projects(workspace_id, id)`
- `topic_knowledge_links` → `learning_topics(workspace_id, id)` **and** `knowledge_entries(workspace_id, id)`
- `project_knowledge_links` → `projects(workspace_id, id)` **and** `knowledge_entries(workspace_id, id)`
- `project_learning_path_links` → `projects(workspace_id, id)` **and** `learning_paths(workspace_id, id)`

**Why this matters:** Even if a client sends a valid `entry_id` belonging to another user's workspace, PostgreSQL rejects the link row outright. Isolation is guaranteed by the schema itself, not only by application code.

---

## 7. Row Level Security (RLS) & Auth-User Deletion

RLS is **intentionally NOT enabled** in [schema.sql](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql). All Supabase-specific security statements live in the separate migration file [supabase-rls.sql](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql).

> [!IMPORTANT]
> RLS **must** be enabled and all policies in `supabase-rls.sql` applied **before** exposing any Daymark table to authenticated frontend clients via Supabase PostgREST.

### Complete single-owner policies (`supabase-rls.sql`)
- `workspaces`: explicit `SELECT`, `INSERT`, `UPDATE` (`USING` + `WITH CHECK`), and `DELETE` policies requiring `owner_id = auth.uid()`.
- All 8 domain and link tables (`knowledge_entries`, `learning_paths`, `learning_topics`, `projects`, `project_objectives`, `topic_knowledge_links`, `project_knowledge_links`, `project_learning_path_links`): explicit `SELECT`, `INSERT`, `UPDATE` (`USING` + `WITH CHECK`), and `DELETE` policies verifying:
  ```sql
  EXISTS (
    SELECT 1 FROM workspaces w
    WHERE w.id = <table>.workspace_id
      AND w.owner_id = auth.uid()
  )
  ```
- Having **both** `USING` and `WITH CHECK` on every `UPDATE` policy prevents a user from modifying rows they do not own **and** prevents reassigning a row's `workspace_id` into another user's workspace.

### Destructive implications of `auth.users` → `workspaces` `ON DELETE CASCADE`
In `supabase-rls.sql`, `workspaces_owner_fk` currently specifies `ON DELETE CASCADE` from `auth.users(id)` to `workspaces.owner_id`:
- **Consequence:** Deleting an authenticated user account will **permanently and irreversibly delete all workspaces owned by that user**, cascading through every `knowledge_entries`, `learning_paths`, `learning_topics`, `projects`, `project_objectives`, and link row in those workspaces.
- **Alternatives and trade-offs (not adopted yet, requires product decision before production Auth):**
  - **`ON DELETE RESTRICT`:** Blocks deleting an `auth.users` row until workspaces are explicitly exported, transferred, or deleted first. Safer against accidental data loss, but complicates self-service account deletion flows.
  - **`ON DELETE SET NULL`:** Leaves orphaned workspaces with `owner_id = NULL` (incompatible with `owner_id SET NOT NULL` and inaccessible under owner-only RLS), requiring manual retention/purge jobs and complicating privacy/GDPR erasure.
  - **Application-level safeguard (recommended alongside `ON DELETE CASCADE`):** Prompt users with an explicit JSON backup export and double confirmation before deleting an account.

### Future multi-user expansion (no table rewrite needed)
Add a `workspace_members (workspace_id, user_id, role)` table later and extend the `EXISTS` predicate in RLS policies to check either `w.owner_id = auth.uid()` or membership in `workspace_members`. Every domain table and composite FK remains unchanged.

### Why frontend validation alone is insufficient
Client-side checks (hooks, `workspaceId` filters, disabled buttons) improve UX but can be bypassed via browser DevTools, curl, or misconfigured queries. PostgreSQL RLS enforces tenant isolation inside the database engine on every query using the verified JWT identity (`auth.uid()`).

---

## 8. Deletion Behaviour (`ON DELETE CASCADE`)

| Deleted Record | Automatically Removed | Preserved Untouched |
| --- | --- | --- |
| `workspaces` row | All owned entries, paths, topics, projects, objectives, and links | Other workspaces |
| `learning_paths` row | Its `learning_topics`, `topic_knowledge_links`, `project_learning_path_links` | `projects`, `knowledge_entries` |
| `learning_topics` row | Its `topic_knowledge_links` | `learning_paths`, `knowledge_entries` |
| `projects` row | Its `project_objectives`, `project_knowledge_links`, `project_learning_path_links` | `knowledge_entries`, `learning_paths` |
| `knowledge_entries` row | Its `topic_knowledge_links`, `project_knowledge_links` | `learning_topics`, `projects` |

Dangling foreign-key references are prevented by design.

---

## 9. Indexing Strategy

Indexes cover Daymark's actual query patterns without over-indexing:
- **Workspace + recent activity:** `(workspace_id, updated_at DESC)` on `knowledge_entries`, `learning_paths`, `projects` (powers Dashboard & list views).
- **Module filters:** `(workspace_id, type, updated_at DESC)` on `knowledge_entries`; `(workspace_id, status, updated_at DESC)` on `learning_topics` and `projects`.
- **Array filters:** GIN indexes on `knowledge_entries.tags` and `projects.technologies`.
- **Ordered child lists:** `(workspace_id, learning_path_id, position, created_at)` on `learning_topics`; `(workspace_id, project_id, position, created_at)` on `project_objectives`.
- **Link reverse lookups & cascade performance:** `(workspace_id, entry_id)` on `topic_knowledge_links` and `project_knowledge_links`; `(workspace_id, learning_path_id)` on `project_learning_path_links`.
- **Owner lookup:** partial index on `workspaces (owner_id) WHERE owner_id IS NOT NULL`.

---

## 10. Migration Compatibility (`daymark-backup` v1 → PostgreSQL)

### Field Mapping

| Backup JSON Field | Target Table.Column | Notes |
| --- | --- | --- |
| `knowledgeVault.entries[].relatedTopics` | `knowledge_entries.related_topics` | Defaults to `'{}'` if omitted |
| `knowledgeVault.entries[].resourceType` | `knowledge_entries.resource_type` | `NULL` when `type <> 'resource'` |
| `knowledgeVault.entries[].createdAt / updatedAt` | `created_at / updated_at` | Preserved ISO strings → `TIMESTAMPTZ` |
| `learningHub.learningPaths[].targetDate` | `learning_paths.target_date` | Empty string `''` → `NULL`; `'YYYY-MM-DD'` → `DATE` |
| `learningHub.learningPaths[].status` | *(not imported)* | Re-derived automatically by `learning_path_progress` |
| `learningHub.topics[].order` | `learning_topics.position` | Zero-based integer |
| `learningHub.topics[].relatedNoteIds[]` | `topic_knowledge_links` rows | One row per valid `(workspace_id, topic_id, entry_id)` |
| `projects.projects[].objectives[]` | `project_objectives` rows | Array index becomes `position` (`0, 1, 2, ...`) |
| `projects.projects[].relatedNoteIds[]` | `project_knowledge_links` rows | One row per valid `(workspace_id, project_id, entry_id)` |
| `projects.projects[].relatedLearningPathIds[]` | `project_learning_path_links` rows | One row per valid `(workspace_id, project_id, learning_path_id)` |
| `projects.projects[].startDate / targetDate` | `start_date / target_date` | Empty string `''` → `NULL` |

### Safe, Transactional & Conflict-Aware Migration Sequence
1. Validate backup JSON strictly (reusing `validateBackupJson`).
2. Inside a single database transaction (or Postgres RPC):
   1. Resolve/create the authenticated user's target `workspaces` row (`owner_id = auth.uid()`). Bind every imported row to that target `workspace_id`.
   2. Process tables in strict FK dependency order:
      1. `knowledge_entries`
      2. `learning_paths`
      3. `learning_topics` (skipping any orphan `learning_path_id` and recording it in the migration report)
      4. `projects`
      5. `project_objectives` (preserving array order as `position`)
      6. Link tables (`topic_knowledge_links`, `project_knowledge_links`, `project_learning_path_links`), skipping dangling references and reporting exact skipped counts/IDs.
3. Preserve original `created_at` and `updated_at` values on insert (the `BEFORE UPDATE` trigger does not fire on `INSERT`).

### Conflict detection & retry semantics
`ON CONFLICT (id) DO NOTHING` prevents duplicate-key crashes on retry, **but by itself it does NOT guarantee safe migration**: if an existing cloud row already shares an `id` with an imported backup record whose content or timestamps differ, `DO NOTHING` silently ignores the difference and hides data divergence.

The future migration utility should therefore:
1. Pre-fetch (or compare inside an RPC) existing records sharing the same `id` (and verify whether they belong to the same `workspace_id` — **never** expose or overwrite records in another user's workspace).
2. Classify every incoming record:
   - **New (`id` absent):** insert as-is (preserving original `id`, `created_at`, `updated_at`).
   - **Identical (`id` exists, normalized fields match):** safely skip (true idempotent retry).
   - **Conflicting (`id` exists, fields differ):** **preserve the existing cloud record** by default, do **not** overwrite it automatically, and record the conflicting `id`, entity type, and `updated_at` timestamps in a report for explicit user review (e.g., keep cloud copy, import as copy with new ID, or manually replace).
   - **Cross-workspace ID collision (belongs to another workspace):** reject and report without disclosing the other workspace's data; generate a new ID only after explicit user confirmation (remapping child/link references inside the import batch).

---

## 11. Validation Status & Required PostgreSQL Verification

> [!WARNING]
> **Live database validation has NOT been performed.** No PostgreSQL server or Supabase project is connected in this environment. Only **static inspection** (regex/structural consistency checks in Node.js) has been completed on `schema.sql` and `supabase-rls.sql`. Static inspection cannot catch runtime planner errors, trigger bugs, view permission quirks, or subtle RLS bypasses.

Before beginning Phase 9.4 (Supabase adapter implementation), execute **both** files against a clean PostgreSQL 15+ database (and a staging Supabase project with Auth enabled) and verify every item below:

### Required Validation Checklist
- [ ] **Clean execution:** `docs/database/schema.sql` runs cleanly end-to-end inside a transaction on an empty PostgreSQL 15+ database with zero extensions installed.
- [ ] **Tables & columns:** All 9 tables, primary keys, `NOT NULL` defaults, and `UNIQUE (workspace_id, id)` constraints exist as expected.
- [ ] **CHECK constraints:** Reject invalid `type`, missing `note`/`concept` content, missing/non-HTTP `resource` URLs, non-null `url`/`code` on wrong entry types, negative `position`, invalid statuses, and `target_date < start_date`.
- [ ] **Composite FK isolation:** Confirm PostgreSQL rejects inserting a `learning_topic`, `project_objective`, or link row connecting IDs from two different workspaces.
- [ ] **Triggers:** Confirm `created_at`/`updated_at` are preserved on `INSERT` and `updated_at` auto-updates on `UPDATE` for all 6 mutable tables.
- [ ] **Derived views:** Verify `learning_path_progress` (0 topics, mixed statuses, all completed) and `project_objective_progress` match `learningHubUtils.js` / `projectsUtils.js`, and confirm `security_invoker = true` is active.
- [ ] **Deletion cascades:** Verify deleting a `knowledge_entry`, `learning_topic`, `learning_path`, `project`, and `workspace` cascades only the expected child/link rows and never deletes unrelated entities.
- [ ] **Supabase Auth & RLS (`supabase-rls.sql`):** Backfill check passes (`owner_id IS NOT NULL`), FK to `auth.users` installs cleanly, RLS is enabled on all 9 tables, and **two separate test users (User A & User B)** confirm:
  - User A can `SELECT`/`INSERT`/`UPDATE`/`DELETE` own records across all 9 tables.
  - User B gets empty/denied results for every operation on User A's records.
  - User A cannot `UPDATE` a row's `workspace_id` into User B's workspace (`WITH CHECK` enforced).
  - Views return zero rows from User A when queried as User B.
  - Account-deletion cascade test confirms the documented `ON DELETE CASCADE` behaviour matches the chosen product policy.

---

## 12. Trade-offs, Assumptions & Unresolved Decisions

### Trade-offs
- **Typed columns vs. JSONB** on `knowledge_entries`: stricter invariants chosen over flexible new types.
- **`TEXT` PKs vs. native `UUID` PKs**: chosen to preserve legacy fallback IDs directly with negligible index overhead at personal/workspace scale.
- **`TEXT[]` for tags/technologies** vs. normalized tag tables: matches current model simplicity; can be normalized later if global tag renaming or tag analytics are required.
- **No stored `learning_paths.status`**: eliminates dual-source-of-truth drift at the cost of a lightweight `LEFT JOIN` + `GROUP BY` view.

### Assumptions & Unresolved Decisions
1. **`updated_at` trigger vs. imported timestamps:** On `INSERT`, explicitly provided `updated_at` values are preserved. On `UPDATE`, `set_updated_at()` refreshes `updated_at` to `now()` automatically.
2. **Duplicate objective/topic ordering:** `position` is not marked `UNIQUE` so reordering transactions can swap/update rows without temporary key collisions; application or RPC logic maintains contiguous `0..n-1` positions.
3. **Topic completion timestamp:** Like the current local model, `learning_topics` has no `completed_at` column yet; "Recently Completed" continues using `updated_at`.
4. **URL validation:** `url ~* '^https?://\S+$'` blocks unsafe schemes and whitespace in SQL while leaving full RFC validation in app code (`new URL()`).
5. **`auth.users` deletion policy:** Confirm whether `ON DELETE CASCADE` (with mandatory export warning) or `ON DELETE RESTRICT` is preferred before enabling self-service account deletion.
6. **Non-auth Supabase transition:** Confirm before Phase 9.4 whether live cloud deployments will require Supabase Auth + `supabase-rls.sql` from day one (strongly recommended for any publicly reachable project).
7. **Multi-user decision:** If collaborative workspaces are later approved, `workspace_members` and role checks (`owner`, `editor`, `viewer`) should be designed as a follow-up migration.
8. **Cross-workspace ID collision policy:** Decide final UX for the rare case where two users import identical non-UUID legacy fallback IDs (`kv-...`, `lp-...`) into a shared cloud database using `TEXT` primary keys.
