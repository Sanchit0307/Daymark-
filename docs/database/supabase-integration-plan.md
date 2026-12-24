# Daymark Phase 9.4 — Supabase Integration Architecture & Migration Plan

> **Status:** Planning document only. No application source code, dependencies, live Supabase project, authentication flow, or SQL execution has been performed.  
> **Related Database Design (Phase 9.3):** [schema-design.md](file:///c:/Users/sanch/Daymark-/docs/database/schema-design.md), [schema.sql](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql), [supabase-rls.sql](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql)

Throughout this document:
- **Current (Verified)** describes code that actually exists in the repository today (`HEAD: 94b6f68`).
- **Proposed (Future)** describes planned architecture for Phase 9.5 and beyond.

---

## 1. Current Architecture Assessment

### Verified data flow (today)

```mermaid
flowchart TD
    UI["Pages & Workspace Components\n(DashboardPage, KnowledgeVaultWorkspace,\nLearningPathsPage, LearningPathDetailPage,\nTopicsPage, ProgressPage,\nProjectListWorkspace, ProjectDetailPage)"]
    Hooks["Async Custom Hooks\nuseKnowledgeVault() | useLearningHub() | useProjects()\n(via useRepositories())"]
    Ctx["RepositoryProvider (src/context/RepositoryContext.jsx)\nDefault workspace: { workspaceId: 'local' }"]
    Contract["Repository Contracts (src/repositories/contracts.js)\nPromise-based JSDoc interfaces"]
    Local["LocalStorage Adapter\nsrc/repositories/local/createLocalRepositories.js"]
    Storage["Module Storage Utilities\nknowledgeVaultStorage.js | learningHubStorage.js | projectsStorage.js\n+ shared src/lib/storage.js"]
    LS[("window.localStorage\ndaymark:knowledge-vault (v1)\ndaymark:learning-hub (v1)\ndaymark:projects (v1)")]
    Settings["Settings Backup & Theme\nsrc/lib/backupUtils.js & preferencesStorage.js\n(direct localStorage envelope access)\ndaymark:preferences (v1)"]

    UI -->|"await CRUD, handle isLoading/error"| Hooks
    Hooks --> Ctx
    Ctx --> Contract
    Contract --> Local
    Local --> Storage
    Storage --> LS
    Settings -.->|"direct read/write/clear"| LS
```

### What can be reused as-is
- **Repository contracts** ([src/repositories/contracts.js](file:///c:/Users/sanch/Daymark-/src/repositories/contracts.js)): Already Promise-based, granular (no `saveAll(array)` requirement), and scoped conceptually by `WorkspaceContext`.
- **Provider injection pattern** ([src/context/RepositoryContext.jsx](file:///c:/Users/sanch/Daymark-/src/context/RepositoryContext.jsx)): Already accepts optional `repositories` and `workspace` props (`createLocalRepositories` is only the default fallback).
- **Async-aware hooks** ([useKnowledgeVault.js](file:///c:/Users/sanch/Daymark-/src/hooks/useKnowledgeVault.js), [useLearningHub.js](file:///c:/Users/sanch/Daymark-/src/hooks/useLearningHub.js), [useProjects.js](file:///c:/Users/sanch/Daymark-/src/hooks/useProjects.js)): Already expose `isLoading`, `error`, `storageNotice`, `reload`, unmount guards (`isMountedRef`), and stale-request protection (`requestVersionRef`).
- **UI mutation guards:** Forms, objectives, documentation, and connection dialogs already `await` promises, disable submit buttons while saving, and display errors inline without closing dialogs on failure.
- **Pure domain utilities:** `knowledgeVaultUtils.js`, `learningHubUtils.js`, `projectsUtils.js`, and `dashboardUtils.js` operate on plain JS objects and require zero database coupling.
- **Backup validation logic:** `validateBackupJson()` in [src/lib/backupUtils.js](file:///c:/Users/sanch/Daymark-/src/lib/backupUtils.js) already enforces strict validation of `daymark-backup` v1 files without silently dropping malformed records.
- **Environment ignore rules:** [.gitignore](file:///c:/Users/sanch/Daymark-/.gitignore) already ignores `.env` and `.env.*` while keeping `.env.example` tracked.

### Verified architectural gaps to resolve before adding Supabase
1. **No authentication layer or auth context:** There is no `AuthProvider`, user identity, or login/logout route yet.
2. **No adapter selection mechanism:** `RepositoryContext` unconditionally falls back to `createLocalRepositories({ workspace: { workspaceId } })`.
3. **No Supabase client module or env config:** `@supabase/supabase-js` is not installed and no `.env.example` exists yet.
4. **Backup utilities are local-only:** `buildBackupPayload()`, `restoreBackupAtomically()`, and `clearAllDaymarkData()` in `src/lib/backupUtils.js` read/write `window.localStorage` directly — they cannot yet export or restore a cloud workspace.
5. **Dual ID generator helper:** `src/lib/knowledgeVaultUtils.js` still defines its own `generateEntryId()` (`kv-...` fallback) instead of reusing `generateUniqueId()` from `src/lib/storage.js`.
6. **Whole-list return contract on mutations:** Every local mutation currently returns the full updated array (`entries`, `projects`, or `learningPaths` + `topics`). For Supabase, either the adapter can return the updated row (updating state in the hook) **or** refresh the affected list/view cleanly to avoid unnecessary network bandwidth.
7. **Database-derived `learning_paths.status`:** Local storage still writes `path.status` inside the envelope, whereas PostgreSQL derives `derived_status` via the `learning_path_progress` view. The Supabase adapter must map `derived_status` → `status` and read progress from the view (or compute via the existing `enrichLearningPaths()` helper after loading `learning_paths` and `learning_topics`).
8. **Per-mount hook state (no shared in-memory cache):** Each mounted hook loads independently from storage. With cloud network latency, navigating between pages or opening `DashboardPage` (which calls 3 hooks) works cleanly, though a lightweight reload/cache improvement can be considered later *only* if network latency feels noticeable.
9. **SQL files not yet executed on a live PostgreSQL 15+ database:** Static review passed in Phase 9.3, but runtime execution and RLS tests have not been run.

---

## 2. Proposed Supabase Architecture

```mermaid
flowchart TD
    UI["React Pages & Components\n(Unchanged module UI + new Auth / Migration UI)"]
    Hooks["Custom Hooks\nuseKnowledgeVault | useLearningHub | useProjects"]
    AuthCtx["AuthProvider (Proposed)\nsession, user, activeWorkspace, authStatus\n(signUp, signIn, signOut, resetPassword)"]
    RepoCtx["RepositoryProvider (Existing, extended)\nSelects adapter from config + Auth state"]
    Contract["Repository Contracts (Existing)\nsrc/repositories/contracts.js"]
    Local["LocalStorageAdapter (Existing)\nworkspaceId: 'local'"]
    Supa["SupabaseAdapter (Proposed)\nsrc/repositories/supabase/\nworkspaceId: cloud workspace UUID"]
    Client["Supabase JS Client\nVITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY"]
    PG[("Supabase PostgreSQL + RLS\n9 tables + 2 security_invoker views\n(auth.uid() ownership enforcement)")]

    UI --> Hooks
    UI --> AuthCtx
    AuthCtx -->|"user + activeWorkspace"| RepoCtx
    Hooks --> RepoCtx
    RepoCtx --> Contract
    Contract -->|"Unauthenticated / local mode"| Local
    Contract -->|"Authenticated cloud mode"| Supa
    Supa --> Client
    Client -->|"HTTPS + User JWT"| PG
```

### How repository selection should work (Proposed)
Use **explicit mode selection** based on configuration + auth state:
1. **Local-only mode (default when Supabase env vars are absent):** App runs identically to today with `createLocalRepositories({ workspace: { workspaceId: 'local' } })`. Developers and personal offline users are never blocked by missing cloud credentials.
2. **Cloud-enabled mode (when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured):**
   - While signed **out**: either remain in local mode (with a clear optional "Sign in to sync to cloud" entry point) **or** show a sign-in gate depending on the product decision in Summary → Decisions Required Before Implementation. Recommended initial default: **stay usable in local mode while signed out**, keeping Daymark personal-first!
   - When signed **in** and a cloud workspace is resolved: `RepositoryProvider` injects `createSupabaseRepositories({ client, workspace: { workspaceId: activeWorkspace.id } })`.

### Where authentication state belongs
Create a dedicated **`AuthProvider`** (`src/context/AuthContext.jsx` + `authContextValue.js` + `useAuth.js`), mirroring the exact Fast Refresh-safe pattern already used by `ThemeContext`:
- Wrap order in `src/App.jsx`:
  ```jsx
  <ThemeProvider>
    <AuthProvider>
      <RepositoryProvider>
        <AppRouter />
      </RepositoryProvider>
    </AuthProvider>
  </ThemeProvider>
  ```
- Why **outside** `RepositoryProvider`? Because `RepositoryProvider` needs the authenticated `user` and resolved `activeWorkspace.id` to instantiate the Supabase adapter cleanly.
- Why **inside** `ThemeProvider`? Theme applies immediately to login/loading/error screens as well.

### How workspace context and identity flow
- Every query in `SupabaseAdapter` explicitly filters/inserts with `workspace_id = workspace.workspaceId`.
- **Important mental model for backend learners:** Passing `workspace_id` from the frontend tells PostgreSQL *which* workspace you intend to access. **RLS** is what actually verifies that the logged-in user (from the cryptographically signed Supabase JWT, exposed inside SQL as `auth.uid()`) *owns* that workspace. Both layers work together.

---

## 3. Authentication Lifecycle (Proposed)

| Lifecycle Event | What Happens | Workspace & Data Behaviour |
| --- | --- | --- |
| **Sign up** | `supabase.auth.signUp({ email, password })` | If email confirmation is enabled, show "Check your email" state before creating a cloud workspace. Once verified/signed in, provision the user's default cloud workspace row (`owner_id = auth.uid()`, `name = 'Personal Workspace'`, generated UUID `id`). |
| **Login** | `supabase.auth.signInWithPassword({ email, password })` | Load the user's workspace(s) (`SELECT ... FROM workspaces WHERE owner_id = auth.uid()`). If none exists yet (e.g., first login after email verification), create the default workspace once (idempotently). Switch `RepositoryProvider` to `SupabaseAdapter`. |
| **Session restoration** | On app mount, `supabase.auth.getSession()` + `supabase.auth.onAuthStateChange(...)` | Show a calm lightweight loading state while checking session so the app does not briefly render the wrong workspace or flash empty data. |
| **Session expiration** | Supabase SDK refreshes tokens automatically; if refresh fails (revoked/expired), `onAuthStateChange` emits `SIGNED_OUT` | Clear in-memory cloud state immediately (do not leave stale private records visible), surface a clear "Session expired — please sign in again" notice, and preserve any unsaved local browser backups untouched. |
| **Logout** | `supabase.auth.signOut()` | Clear React state / switch back to local mode (or sign-in view). **Never** delete `daymark:knowledge-vault`, `daymark:learning-hub`, `daymark:projects`, or `daymark:preferences` on logout! |
| **Password recovery** | `supabase.auth.resetPasswordForEmail(email, { redirectTo })` → user returns on recovery link → `supabase.auth.updateUser({ password })` | Dedicated minimal reset screen; does not affect workspace data. |
| **Existing workspace ownership** | All cloud workspaces have non-null `owner_id` referencing `auth.users(id)` | Single-owner enforcement via `supabase-rls.sql`. Future multi-user sharing extends this with `workspace_members` without rewriting domain tables. |

### Transitioning `'local'` → Authenticated Cloud Workspace
- Local records today exist under the logical context `{ workspaceId: 'local' }` (no `workspaceId` stored on individual records).
- **Never** insert a shared literal `'local'` primary key into the cloud `workspaces` table (multiple users would collide on the primary key!).
- Instead, when a user signs in for the first time:
  1. Provision a **unique** cloud workspace UUID (`crypto.randomUUID()` / `gen_random_uuid()::text`) owned by `auth.uid()`.
  2. Detect if non-empty local data exists in `localStorage`.
  3. **Offer** (never silently force!) an explicit migration flow: *"We found local Daymark data in this browser (X notes, Y paths, Z projects). Would you like to preview and import it into your cloud workspace?"*
  4. Keep the original `localStorage` data intact until the user verifies the cloud workspace and chooses if/when to clear local data manually.

---

## 4. Existing User Data Migration Plan (Proposed)

Uploading all local records blindly with `upsert` or `INSERT` is unsafe because it can duplicate items, silently overwrite edits, fail mid-way leaving broken relationships, or crash on malformed legacy fields.

### Step-by-step safe migration workflow

1. **Pre-flight backup prompt:** Recommend downloading a fresh `daymark-backup-YYYY-MM-DD.json` export before migrating.
2. **Read & validate existing envelopes:**
   - Reuse `readVaultEntries()`, `readLearningHubData()`, `readProjectsData()`, and `buildBackupPayload()` from existing modules.
   - Validate strictly with `validateBackupJson()` (catches invalid URLs, missing required fields, bad dates/timestamps, duplicate IDs, and orphan topics before touching the database).
   - **Empty workspace case:** If all collections are empty (`0` entries, `0` paths, `0` topics, `0` projects), skip migration immediately and show the clean empty cloud workspace.
3. **Target workspace binding:**
   - Bind every imported row to the authenticated user's real cloud `workspace_id` (not `'local'`).
   - Keep `daymark:preferences` (`theme`) in `localStorage` as a device preference (it is intentionally outside the 9 database tables in Phase 9.3).
4. **Record mapping across all 9 tables:**

| Source (`daymark-backup` v1 / `localStorage`) | Target PostgreSQL Table | Key Transformation Notes |
| --- | --- | --- |
| *(authenticated user session)* | `workspaces` | Use/create owned cloud workspace UUID (`owner_id = auth.uid()`). |
| `knowledgeVault.entries[]` | `knowledge_entries` | Preserve `id`, `title`, `type`, `content`, `tags`, `createdAt → created_at`, `updatedAt → updated_at`; `relatedTopics → related_topics` (default `'{}'`); `resourceType → resource_type` (`NULL` unless `resource`); `url` (`NULL` unless `resource`); `language`/`code` (`NULL` unless `snippet`). |
| `learningHub.learningPaths[]` | `learning_paths` | Preserve `id`, `title`, `description`, `goal`, `created_at`, `updated_at`; `targetDate === ''` → `NULL`; **omit** `status` (derived by `learning_path_progress` view). |
| `learningHub.topics[]` | `learning_topics` | Preserve `id`, `learningPathId → learning_path_id`, `title`, `description`, `status`, `order → position`, `created_at`, `updated_at`. |
| `projects.projects[]` | `projects` | Preserve `id`, `name`, `description`, `status`, `technologies`, `documentation`, `created_at`, `updated_at`; `startDate`/`targetDate === ''` → `NULL`. |
| `projects.projects[].objectives[]` | `project_objectives` | One row per objective: preserve `id`, `title`, `completed`; array index → `position` (`0, 1, 2, ...`). Use parent project's timestamps for `created_at`/`updated_at` on initial import. |
| `learningHub.topics[].relatedNoteIds[]` | `topic_knowledge_links` | One row per `(workspace_id, topic_id, entry_id)` where both exist. |
| `projects.projects[].relatedNoteIds[]` | `project_knowledge_links` | One row per `(workspace_id, project_id, entry_id)` where both exist. |
| `projects.projects[].relatedLearningPathIds[]` | `project_learning_path_links` | One row per `(workspace_id, project_id, learning_path_id)` where both exist. |

5. **Execution order & atomicity:**
   - Preferred approach: run the import inside a **single PostgreSQL RPC function** (e.g., `import_workspace_backup(p_workspace_id, p_payload)`) wrapped in a database transaction. If step 6 fails, steps 1–5 roll back automatically — **zero partial migrations**.
   - Fallback (if inserting via sequential client API calls): strictly follow FK dependency order (`knowledge_entries` → `learning_paths` → `learning_topics` → `projects` → `project_objectives` → link tables) and track a manifest of inserted IDs so a failed run can report exactly what succeeded and retry safely using conflict detection (Section 5).
6. **Preventing duplicates & handling retries:**
   - Every table uses its preserved `id` as primary key; retries classify each record before writing (Section 5) rather than blindly inserting.
   - Link tables have composite primary keys (`(workspace_id, topic_id, entry_id)`, etc.), naturally preventing duplicate links.
7. **Post-migration verification report:**
   - Compare source counts vs. database row counts across all 9 tables.
   - Display a summary showing: `inserted`, `identical (already present)`, `conflicts (kept cloud copy)`, `skipped orphan/dangling links`.
   - Confirm derived view `learning_path_progress` and `project_objective_progress` values match the original local workspace percentages.
8. **Preserve local data until verified:**
   - Migration **never** clears `localStorage` automatically.
   - Only after the user reviews the verification report should an optional "Clear local copy" action (requiring explicit confirmation) be offered.

---

## 5. Migration Conflict Handling Strategy (Proposed)

Consistent with Phase 9.3, Daymark uses four explicit classifications — **never** silent overwrites or silent drops:

| Classification | Condition | Default Behaviour | User Action Required? |
| --- | --- | --- | --- |
| **New record** | Incoming `id` does not exist anywhere in the database | Insert preserving original `id`, `created_at`, and `updated_at`. | No (included in pre-import summary count). |
| **Identical record** | Incoming `id` exists in the **same** cloud workspace and normalized fields match | Skip safely (true idempotent retry). | No (reported as "Already synced / identical"). |
| **Conflicting record** | Incoming `id` exists in the **same** cloud workspace, but content/fields/timestamps differ | **Preserve existing cloud record** by default. Do **not** overwrite automatically. | **Yes.** Show side-by-side summary (`local updatedAt` vs `cloud updatedAt`, field differences) with choices: *Keep cloud copy* (default), *Import local as new copy* (new UUID), or *Replace cloud copy* (explicit overwrite). |
| **Cross-workspace ID collision** | Incoming `id` already exists in **another** user's workspace (possible with legacy non-UUID fallback IDs like `kv-...`, `lp-...`, `prj-...`) | **Reject** the colliding ID without exposing any data from the other workspace. | **Yes (confirm remap).** Offer to remap colliding local IDs using a complete ID mapping registry (see below) before inserting. |

### Security requirements for `SECURITY DEFINER` migration & collision RPCs
Because `SECURITY DEFINER` functions execute with the **privileges of the function owner** (which typically bypasses RLS in PostgreSQL), they must enforce strict authorization manually — **RLS will NOT protect calls inside them**:
- **Verify workspace ownership first:** Check inside the function that `auth.uid()` is non-null and owns `p_workspace_id` (`EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = p_workspace_id AND w.owner_id = auth.uid())`), raising an authorization exception immediately if false.
- **Explicit safe `search_path`:** Declare `SET search_path = ''` (or a minimal explicit path such as `SET search_path = pg_catalog, public`) and schema-qualify all table/function references so callers cannot hijack resolution with shadowed objects.
- **Minimal execution grants:** Explicitly run `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon;` and `GRANT EXECUTE ON FUNCTION ... TO authenticated;`.
- **Zero cross-user data leakage:** Never return another user's row contents, titles, timestamps, owner IDs, or workspace IDs. Collision checks should return only minimal caller-scoped indicators (e.g., whether a proposed ID is unavailable / requires remapping) and avoid revealing unnecessary metadata about other tenants.
- **Mandatory negative testing:** Live staging tests must invoke every `SECURITY DEFINER` RPC with (a) no session (`anon`), (b) a non-existent `workspace_id`, and (c) another user's real `workspace_id`, confirming rejection with no data leaked.

### Complete ID remapping registry requirements
Whenever any imported record ID is remapped (e.g., due to a cross-workspace collision or an explicit "Import local as new copy" choice), the migration must build and apply a **complete per-entity ID mapping registry** (`entityType -> Map<oldId, newId>`) **before** inserting dependent rows:
- **Knowledge Vault entries (`entryId`):** rewrite references in `learningHub.topics[].relatedNoteIds[]` → `topic_knowledge_links.entry_id` and `projects.projects[].relatedNoteIds[]` → `project_knowledge_links.entry_id`.
- **Learning Paths (`learningPathId`):** rewrite parent-child references in `learningHub.topics[].learningPathId` → `learning_topics.learning_path_id` and link references in `projects.projects[].relatedLearningPathIds[]` → `project_learning_path_links.learning_path_id`.
- **Learning Topics (`topicId`):** rewrite `topic_knowledge_links.topic_id` when inserting links for the remapped topic.
- **Projects (`projectId`):** rewrite parent-child references in `project_objectives.project_id`, `project_knowledge_links.project_id`, and `project_learning_path_links.project_id`.
- **Project Objectives (`objectiveId`):** record new objective IDs in the registry so duplicate/colliding objective IDs cannot fail or silently collide on import.
- **Post-remap integrity validation (mandatory before commit):** Verify inside the transaction/import check that every `learning_topics.learning_path_id`, `project_objectives.project_id`, and link-table FK resolves to an existing record inside the **target `workspace_id`**, with zero orphaned or mis-linked records remaining (reporting any pre-existing dangling source links explicitly).

---

## 6. Local-First vs. Cloud-First Behaviour

| Dimension | Pure Local-First (Sync Engine) | Cloud-First (Supabase Direct) | Hybrid Initial Recommendation |
| --- | --- | --- | --- |
| Implementation complexity | Very high (CRDTs/conflict queues, tombstones, background sync) | Low–medium (standard async REST/PostgREST calls) | **Low–medium** |
| Data consistency | Eventual (subtle merge bugs) | Strong (PostgreSQL is single source of truth) | **Strong when signed in** |
| Offline editing | Full | Read-only/blocked while offline | Graceful error + keep user's unsaved form text |
| Risk of losing work | Low if sync works, high if queue corrupts | Low if forms keep drafts on failed save | **Low** (forms already preserve drafts on error!) |
| Multiple browser tabs | Complex broadcast sync | Simple refresh/refetch + optional `focus` reload | **Refetch on tab focus** (`visibilitychange`) initially |

### Recommended strategy for Daymark's first Supabase milestone
Adopt **Mode-Switched Cloud-First** (keep `LocalStorageAdapter` for offline/unauthenticated local mode; use `SupabaseAdapter` as the single source of truth when signed in to a cloud workspace). **Do not** build a complex real-time or offline-sync engine yet.

Practical UX rules for cloud mode:
- **Loading states:** Show existing clean loading indicators (already wired on `LearningPathDetailPage` and `ProjectDetailPage`; add subtle loading placeholders on list views/Dashboard when `isLoading` is `true` so empty states don't flash during network fetches).
- **Network failures & failed writes:** Because existing forms **do not close on `{ ok: false }`** and display `submitError` inline, the user's draft text stays safe in the form for immediate retry.
- **Retry behaviour:** Keep retries manual/explicit ("Try again" button on failed loads/saves). Avoid blind automatic retry loops on non-idempotent inserts (which can create duplicate records).
- **Offline access:** Detect `navigator.onLine === false` as an advisory banner ("You appear to be offline — cloud changes may fail until reconnected. Local backup export remains available.").
- **Multiple browser tabs:** Start with a lightweight refetch on `visibilitychange` (when tab becomes active again) and a manual refresh option. Defer Supabase Realtime subscriptions until actually needed (the `subscribe()` method already exists on the repository contract, so adding it later requires zero hook rewrites).

---

## 7. Security & Database Deployment Checklist

### Key handling & environment variables
- Frontend env vars (Vite exposes only `VITE_*` variables into the public browser bundle):
  - `VITE_SUPABASE_URL` — project API URL (public).
  - `VITE_SUPABASE_ANON_KEY` — publishable/anon key (public, safe **only** because RLS protects every row).
- Add a tracked `.env.example` documenting those two variables with placeholder values. Keep real `.env` / `.env.local` out of Git (already ignored by `.gitignore`).

> [!CAUTION]
> **NEVER expose the Supabase `service_role` key in frontend code, `VITE_*` variables, client scripts, or Git.**  
> The `service_role` key bypasses **all** Row Level Security policies and grants unrestricted read/write/delete access to every user's data across the entire database. It belongs strictly in trusted server-side environments (Edge Functions, backend scripts, CI secrets) if ever needed.

### Schema, table, view, and default privileges (grants)
**RLS filters rows — it does NOT grant permissions.** A role still needs explicit PostgreSQL privileges to touch a schema, table, or view, and overly broad grants can expose objects unintentionally if RLS is accidentally omitted on a future table.

Before going live, explicitly configure and audit privileges across all layers:
- **Schema-level `USAGE`:** Ensure `REVOKE ALL ON SCHEMA public FROM anon;` is considered carefully for your Supabase setup (never break built-in Supabase roles unnecessarily) and confirm `authenticated` has `USAGE` on the application schema.
- **Table privileges (all 9 tables):**
  - `REVOKE ALL ON TABLE ... FROM PUBLIC, anon;` (unauthenticated callers must have **zero** access to Daymark tables).
  - `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ... TO authenticated;` (explicitly restrict to intended DML only — no `TRUNCATE`, `REFERENCES`, or `TRIGGER` grants for client roles).
- **View privileges (`learning_path_progress`, `project_objective_progress`):**
  - `REVOKE ALL ON TABLE learning_path_progress, project_objective_progress FROM PUBLIC, anon;`
  - `GRANT SELECT ON TABLE learning_path_progress, project_objective_progress TO authenticated;` (read-only).
  - Verify `security_invoker = true` is active on both views so caller RLS policies apply.
- **Default privileges for future tables and views:** Configure `ALTER DEFAULT PRIVILEGES` for the migration/owner role so newly created tables, views, or functions do **not** silently grant access to `PUBLIC` or `anon` before RLS and explicit grants are reviewed.
- **Verification under RLS:** Confirm on staging that `authenticated` users can perform *only* their intended `SELECT`/`INSERT`/`UPDATE`/`DELETE` operations on their own workspace rows — and that `anon` callers receive permission-denied errors on every table, view, and RPC.

### Auth, RLS, and workspace ownership
- Execute SQL files strictly in order on a clean staging DB (**staging validations completed on `daymark-staging` — NOT production**):
  1. [schema.sql](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql) (executed & manually validated on `daymark-staging` for tables, views, progress calculations, triggers, selected CHECK constraints [invalid project status and negative objective position], cross-workspace FK protection, and project/objective + workspace/project cascades; `set_updated_at()` `search_path` warning fixed and Security Advisor reports zero warnings and zero errors)
  2. [supabase-rls.sql](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql) (executed & catalog-verified on `daymark-staging` — enforces `owner_id NOT NULL`, attaches `auth.users(id)` FK with **`ON DELETE RESTRICT`**, 9/9 tables RLS enabled, 36/36 policies scoped `TO authenticated` using `(SELECT auth.uid())`)
  3. [grants.sql](file:///c:/Users/sanch/Daymark-/docs/database/grants.sql) (executed & catalog-verified on `daymark-staging` — grants/revokes verified for all 9 tables and 2 views, and the default privilege correction for `postgres` revoking `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` from `authenticated` on future tables was applied and verified)
- Never expose tables to frontend clients before runtime two-user authenticated RLS isolation, authenticated view behaviour under RLS, and live HTTP `anon` denial are verified.
- **`auth.users` deletion policy (decided — `ON DELETE RESTRICT`):** Deleting an authenticated user is blocked while they still own any workspace row, preventing accidental permanent loss of all Daymark data. Account deletion flows must guide the user through exporting a backup and explicitly deleting (or transferring) owned workspaces first.

### Prerequisites before applying SQL to a live Supabase project
1. Create a **staging / dev** Supabase project separate from any future production project.
2. Confirm PostgreSQL version is **15+** (required for `WITH (security_invoker = true)` on views).
3. Verify zero rows exist with `workspaces.owner_id IS NULL` before running `supabase-rls.sql`.
4. Decide email confirmation settings, password recovery redirect URLs, and allowed CORS/site URLs in Supabase Auth settings.
5. Configure explicit `anon` revoke / `authenticated` grants.

---

## 8. Backup, Restore & Rollback Strategy

### Preserving `daymark-backup` v1 compatibility
- The `daymark-backup` v1 JSON structure stays **100% unchanged** across both local and cloud modes.
- **Exporting cloud data:** Add an adapter-aware export helper (e.g., `buildBackupPayloadFromRepositories(repositories)`) that fetches `knowledgeVault.listEntries()`, `learningHub.listData()`, and `projects.listProjects()` plus current `preferences` from `localStorage`, assembling the exact same `daymark-backup` v1 envelope.
- Users can therefore move freely between **local → backup JSON → cloud** and **cloud → backup JSON → local**.

### Recovering from failed migrations or restores
- **Database-side atomicity:** Wrap cloud backup restores / migrations in a PostgreSQL transaction/RPC so any failure rolls back completely.
- **No destructive auto-migration:** Migration reads `localStorage` **read-only**; original local envelopes remain intact until the user manually verifies cloud data and explicitly deletes local records.
- **Schema evolution safety:** When future schema changes occur, apply additive migrations (`ALTER TABLE ... ADD COLUMN ... NULL`) first, keep backups versioned (`version: 2` only when breaking), and test every migration on a staging copy with a real exported backup first.
- **Recommended cloud restore behaviour (finalized):**
  - **Default: Merge with conflict review.** Restoring a backup into an existing cloud workspace inserts new records, safely skips identical records, and **preserves existing cloud records** on conflict unless the user explicitly resolves each conflict (keep cloud, import as new copy with remapped IDs, or explicitly replace).
  - **Full workspace replacement is a separate destructive operation.** Never bundle full-replace behaviour inside the default restore button. If implemented, expose it as a distinct destructive action requiring (1) an explicit pre-restore backup export prompt/download and (2) strong explicit confirmation (e.g., two-step confirmation matching the local Reset Workspace pattern).

---

## 9. Testing Strategy

### Automated unit & integration tests (can run locally without Supabase)
- **Existing `localStorage` compatibility:** Re-run existing Node.js tests for `knowledgeVaultStorage`, `learningHubStorage`, `projectsStorage`, `dashboardUtils`, `backupUtils`, and `createLocalRepositories`.
- **Backup validation & conflict classifier:** Pure unit tests classifying `new`, `identical`, `conflicting`, and `dangling link` cases without touching a database.
- **Supabase adapter unit tests (mocked client):** Verify every repository method builds the correct table query, filters by `workspace_id`, maps snake_case ↔ camelCase cleanly, maps `derived_status` / view columns accurately, and returns structured `{ ok, error }` objects on errors.
- **Lint & build:** `npm run lint` and `npm run build` after every phase.

### Manual browser tests (local UI)
- Confirm local-only mode still works cleanly with **no** `.env` / Supabase keys configured.
- Verify loading states (no empty-state or "not found" flash), inline error display keeping user form drafts intact on simulated failure, duplicate-submit prevention, and Settings backup export/import/reset.
- Verify desktop and mobile layouts in both light and dark themes.

### Live Supabase staging tests (`daymark-staging` only — NOT production; runtime Auth/RLS tests UNTESTED)
- **Schema, RLS & grants catalog execution (completed on `daymark-staging`):** `schema.sql`, `supabase-rls.sql`, and `grants.sql` (plus the `postgres` default privilege correction and `set_updated_at()` `SET search_path = ''` fix) have been executed and catalog-verified on staging. Security Advisor reports zero warnings and zero errors. Runtime verification checks listed below remain **UNTESTED**.
- **Authentication:** Sign up (with confirmation flow), login, session restore on refresh, expired session handling, logout (confirm local data untouched), and password recovery email link.
- **CRUD & derived views:** Full create/read/update/delete across all 9 tables; verify `learning_path_progress` and `project_objective_progress` match app calculations; verify `ON DELETE CASCADE` removes only expected child/link rows.
- **Two-user security / RLS verification:**
  - Create **User A** and **User B** on staging.
  - Confirm User B gets zero rows / denied errors trying to `SELECT`, `INSERT`, `UPDATE`, or `DELETE` User A's rows across all 9 tables and both views.
  - Confirm User A cannot `UPDATE` a row's `workspace_id` into User B's workspace (`WITH CHECK` check).
  - Confirm unauthenticated (`anon`) requests return denied errors after tightening schema, table, view, and default privileges/grants.
  - Invoke every `SECURITY DEFINER` RPC with no session, a non-existent `workspace_id`, and another user's `workspace_id`; confirm authorization rejects every unauthorized call with zero leaked metadata.
- **Migration, ID remapping & conflict testing:** Import empty backup, import full backup (preserving IDs, timestamps, cross-module links), retry same backup (confirm `identical` skips with zero duplicates), modify one cloud record and re-import (confirm `conflicting` preserves cloud copy and surfaces for review), force a colliding ID and verify the complete ID mapping registry rewrites all dependent references (topics, objectives, knowledge links, project-learning-path links) with zero orphaned or mis-linked records, and simulate network error mid-import (confirm transaction rollback).
- **Backup round-trip:** Export from cloud → inspect JSON → restore into clean local workspace and verify counts, timestamps, and links match.

---

## 10. Phased Implementation Roadmap

Each phase is independently testable and shippable — auth, database integration, and migration are intentionally separated.

| Phase | Objective | Key Features | Expected Files / Components | Dependencies | Acceptance Criteria | Main Risks |
| --- | --- | --- | --- | --- | --- | --- |
| **9.5 — Staging DB Validation & Prep (in progress)** | Validate Phase 9.3 SQL on a real database | On `daymark-staging` (not production): `schema.sql`, `supabase-rls.sql` (9/9 RLS, 36/36 policies `TO authenticated`), `grants.sql` (9 tables, 2 views + `postgres` default privilege fix), and `set_updated_at()` `search_path` fix (Security Advisor: 0 warnings/errors) applied & catalog-verified; `.env.example` & unified `generateUniqueId('kv')` added | `docs/database/grants.sql`, `docs/database/supabase-rls.sql`, `docs/database/schema.sql`, `.env.example`, `src/lib/knowledgeVaultUtils.js` | Auth test users / HTTP session testing on `daymark-staging` | Two-user RLS isolation, authenticated view reads under RLS, live HTTP `anon` denial, and `ON DELETE RESTRICT` runtime test (all **UNTESTED**) | Non-idempotent RLS script; Auth/PostgREST runtime checks pending |
| **9.6 — Supabase Client & Auth Foundation** | Add optional Auth without changing data storage yet | Install `@supabase/supabase-js`; lazy client init (no-op if env absent); `AuthProvider`/`useAuth`; sign-up, login, logout, password recovery, session restore UI in Settings/route | `src/lib/supabaseClient.js`, `src/context/AuthContext.jsx`, `src/context/authContextValue.js`, `src/hooks/useAuth.js`, minimal auth dialog/page | Phase 9.5 | App runs normally in local mode without env vars; full auth lifecycle works on staging; logout leaves localStorage intact | Email confirmation / redirect URL misconfiguration |
| **9.7 — Supabase Repository Adapter** | Implement cloud persistence behind existing contracts | `createSupabaseRepositories` implementing all 3 contracts (`snake_case` ↔ `camelCase`, `learning_path_progress` & `project_objective_progress` mapping, `workspace_id` scoping); extend `RepositoryProvider` to switch when signed in | `src/repositories/supabase/createSupabaseRepositories.js`, `src/repositories/supabase/mappers.js`, `src/context/RepositoryContext.jsx`, `src/App.jsx` | Phase 9.6 | All existing modules work identically against Supabase staging; two-user RLS isolation passes; local mode unaffected | Query shape mismatches; `position` reorder race conditions |
| **9.8 — Cloud Backup & Migration Utility** | Safe `localStorage → Supabase` migration & cloud backup | Conflict classifier (`new`, `identical`, `conflicting`, `cross-workspace collision`); transactional import RPC; verification summary UI; adapter-aware cloud JSON export | `src/lib/migrationUtils.js`, `docs/database/migration-rpc.sql`, `src/components/settings/CloudMigrationDialog.jsx`, `src/lib/backupUtils.js` | Phase 9.7 | Empty/full/retry/conflict imports behave per Section 5; failed migration rolls back; localStorage never auto-deleted | Legacy fallback ID collisions; partial failure if not using RPC |
| **9.9 — Polish, Error Resilience & Hardening** | Production readiness | Offline banner, tab-focus refresh (`visibilitychange`), list loading skeletons (no empty-state flash), manual retry button, optional account-deletion export warning | `src/hooks/useKnowledgeVault.js`, `useLearningHub.js`, `useProjects.js`, small UI banners | Phase 9.8 | Graceful offline & network-failure UX; zero regressions in lint/build/tests | Accidental silent retries creating duplicates |

---

## Summary

### 1. Recommended Architecture
Keep **Mode-Switched Cloud-First** behind the existing `RepositoryProvider` and JSDoc repository contracts:
- `LocalStorageAdapter` stays the default when unauthenticated or unconfigured (preserving Daymark's personal-first offline experience).
- `SupabaseAdapter` activates when configured and signed in, scoped to an owned cloud workspace UUID (`auth.uid()` verified by PostgreSQL RLS).
- Defer real-time sync and offline write-queues until real usage warrants the complexity.

### 2. Decisions Required Before Implementation
1. **Signed-out behaviour:** Stay usable in local mode when signed out (recommended) vs. require login when Supabase env vars are set?
2. **`auth.users` deletion policy (decided):** **`ON DELETE RESTRICT`** — deleting a user is blocked until owned workspaces are explicitly exported and deleted/transferred (protects against accidental permanent data loss).
3. **Cross-workspace fallback ID collision UX:** Automatically offer to remap colliding non-UUID legacy IDs (`kv-...`, `lp-...`) to fresh UUIDs inside the import batch?
4. **Cloud restore policy (decided):** Default to **merge with conflict review** (preserving existing cloud records unless explicitly resolved). Any future **full workspace replacement** must remain a separate destructive action requiring a pre-restore backup and explicit confirmation.
5. **Production hosting & Auth configuration:** The separate `daymark-staging` Supabase project already exists and has been used for staging SQL validation. Production hosting, email confirmation requirement, and password reset redirect URLs remain future decisions.

### 3. Implementation Phase Roadmap
1. **Phase 9.5:** Validate Phase 9.3 SQL + grants on staging PostgreSQL 15+; add `.env.example`; unify `generateEntryId()`.
2. **Phase 9.6:** Install `@supabase/supabase-js` and implement `AuthProvider` lifecycle (keeping `localStorage` active for domain data).
3. **Phase 9.7:** Implement `createSupabaseRepositories` and wire mode switching in `RepositoryProvider`.
4. **Phase 9.8:** Build transactional migration RPC, conflict review UI, and adapter-aware cloud backup export.
5. **Phase 9.9:** Add offline notice, focus-refetch, loading skeletons, manual retry UX, and end-to-end hardening.

### 4. Staging Validations Completed vs. Explicitly Untested
**Completed on `daymark-staging` (STAGING ONLY — NOT production):**
- `docs/database/schema.sql` — 9 tables, 2 views, learning/project progress calculations, `updated_at` triggers, selected `CHECK` constraints (invalid project status and negative objective position), cross-workspace FK protection, and project/objective + workspace/project cascade deletion manually validated.
- `public.set_updated_at()` `search_path` warning fixed (`SET search_path = ''`); Supabase Security Advisor reports **zero warnings and zero errors**.
- `docs/database/supabase-rls.sql` — executed and catalog-verified (9/9 tables have RLS enabled, 36/36 policies exist and are scoped `TO authenticated`, `owner_id NOT NULL`, `workspaces_owner_fk` uses `ON DELETE RESTRICT`).
- `docs/database/grants.sql` — executed and catalog-verified for all 9 tables and 2 views; default privilege correction for `postgres` (revoking `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` on future tables from `authenticated`) applied and verified.

**Still UNTESTED (Phase 9.5 is NOT fully complete):**
- **Two-user authenticated RLS isolation** (`SELECT`, `INSERT`, `UPDATE` with `WITH CHECK`, `DELETE`).
- **Authenticated view behaviour under RLS** (`security_invoker = true` on `learning_path_progress` and `project_objective_progress`).
- **Live HTTP `anon` denial** via PostgREST across all tables and views.
- **Auth-user deletion restriction (`ON DELETE RESTRICT`) runtime test** on `auth.users`.
- Remaining link-table delete cascades for `knowledge_entries`, `learning_paths`, and `learning_topics`.
- Remaining Knowledge Vault `CHECK` constraints (conditional checks, URL validation, and type-specific field exclusivity).
- Unauthorized `workspace_id` rejection tests for future `SECURITY DEFINER` RPCs.
- Supabase Auth flows (sign up, email verification, token refresh/expiration, password recovery, sign out).
- Transactional backup import RPC, conflict detection, cross-workspace ID collision checking, and complete post-remap reference validation.
- Network latency, offline recovery, and multi-tab focus-refetch UX.
