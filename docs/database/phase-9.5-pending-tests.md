# Daymark — Phase 9.5 Pending Staging Validation Tests

**Purpose:** Actionable checklist of the remaining runtime validations for Phase 9.5 so the next session can resume cleanly without losing context.

> **Environment:** `daymark-staging` (**STAGING ONLY — NOT production**).
> **Branch:** `feature/supabase-staging-validation`
> **Safety rules:** Never test against production. Do not commit test credentials. Do **not** re-run `docs/database/supabase-rls.sql` on `daymark-staging` (it is intentionally non-idempotent). Clean up all temporary test users and rows after verification.

---

## Already Validated (Context From Project Docs)

Per [`docs/database/supabase-integration-plan.md`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-integration-plan.md), [`docs/database/supabase-rls.sql`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql), and [`docs/database/grants.sql`](file:///c:/Users/sanch/Daymark-/docs/database/grants.sql):

- `schema.sql` executed on `daymark-staging`: 9 tables, 2 views, learning/project progress calculations, `updated_at` triggers, selected `CHECK` constraints (**invalid project status** and **negative objective position** only), cross-workspace FK protection, and project/objective + workspace/project cascade deletion.
- `public.set_updated_at()` fixed with `SET search_path = ''`; Supabase Security Advisor reports **0 warnings and 0 errors**.
- `supabase-rls.sql` executed and **catalog-verified**: 9/9 tables have RLS enabled, 36/36 policies exist and target `authenticated`, `owner_id NOT NULL`, `workspaces_owner_fk` configured with `ON DELETE RESTRICT`.
- `grants.sql` executed and **catalog-verified**: explicit grants/revokes verified across all 9 tables and 2 views; `postgres` default privilege correction (revoking `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` on future tables from `authenticated`) applied and verified.

Phase 9.5 is **not complete** until every section below passes at runtime.

---

## Prerequisites for Sections 1–4

- Create two throwaway Auth test users (**User A** and **User B**) in `daymark-staging` Auth (or via Supabase Admin API outside chat logs).
- Obtain real JWT sessions for User A and User B so requests execute as the `authenticated` role through PostgREST (do **not** simulate RLS using the `postgres` SQL Editor role).
- Use the staging publishable / `anon` key (without a user JWT) for Section 3.

---

## 1. Two-User Authenticated RLS Isolation Tests

Scope: All 9 tables — `workspaces`, `knowledge_entries`, `learning_paths`, `learning_topics`, `projects`, `project_objectives`, `topic_knowledge_links`, `project_knowledge_links`, `project_learning_path_links`.

| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| RLS-01 | User A creates a workspace + sample rows across all 9 tables, then reads/updates/deletes own rows. | All operations succeed for User A's owned rows. | **NOT TESTED** |
| RLS-02 | User B creates a separate workspace + sample rows across all 9 tables, then reads/updates/deletes own rows. | All operations succeed for User B's owned rows. | **NOT TESTED** |
| RLS-03 | User A runs `SELECT` against all 9 tables targeting User B's IDs. | Returns `0` rows (no data leaked). | **NOT TESTED** |
| RLS-04 | User B runs `SELECT` against all 9 tables targeting User A's IDs. | Returns `0` rows (no data leaked). | **NOT TESTED** |
| RLS-05 | User A attempts `UPDATE` / `DELETE` on User B's rows (and vice versa) across all 9 tables. | Affects `0` rows; target data remains unchanged. | **NOT TESTED** |
| RLS-06 | User A attempts to `UPDATE` own `workspaces.owner_id` to User B's UUID (and vice versa). | Rejected by `workspaces_update_own` `WITH CHECK`. | **NOT TESTED** |
| RLS-07 | User A attempts to `INSERT` rows into any domain/link table using User B's `workspace_id` (and vice versa). | Rejected by the table's `*_insert_own` `WITH CHECK` policy. | **NOT TESTED** |
| RLS-08 | User A attempts to `UPDATE` a domain/link row's `workspace_id` to User B's `workspace_id`. | Rejected by `*_update_own` `WITH CHECK`. | **NOT TESTED** |

---

## 2. Authenticated Access to `security_invoker` Views

Views: `public.learning_path_progress` and `public.project_objective_progress` (both defined with `WITH (security_invoker = true)`).

| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| VIEW-01 | User A runs `SELECT` on `learning_path_progress` and `project_objective_progress`. | Succeeds and returns **only** User A's rows; derived counts/percentages/status match User A's topics and objectives. | **NOT TESTED** |
| VIEW-02 | User B runs `SELECT` on both views. | Succeeds and returns **only** User B's rows; User A's rows are never visible. | **NOT TESTED** |
| VIEW-03 | User A attempts `INSERT`, `UPDATE`, or `DELETE` on either view. | Denied (`authenticated` holds `SELECT` only). | **NOT TESTED** |

---

## 3. Anonymous (`anon`) PostgREST Access-Denial Tests

Execute real HTTP requests against the `daymark-staging` REST endpoint with the `anon` key and **no** authenticated user JWT.

| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| ANON-01 | `GET` (SELECT) on all 9 Daymark tables as `anon`. | HTTP `401` / `403` permission denied; zero rows returned. | **NOT TESTED** |
| ANON-02 | `POST` / `PATCH` / `DELETE` on Daymark tables as `anon`. | HTTP `401` / `403` permission denied; no rows created or modified. | **NOT TESTED** |
| ANON-03 | `GET` (SELECT) on `learning_path_progress` and `project_objective_progress` as `anon`. | HTTP `401` / `403` permission denied; zero rows returned. | **NOT TESTED** |

---

## 4. `auth.users` `ON DELETE RESTRICT` Runtime Test

Constraint: `workspaces_owner_fk` (`workspaces.owner_id -> auth.users(id) ON DELETE RESTRICT`).

| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| DEL-01 | Attempt to delete throwaway User A via Auth Admin API (or SQL) while User A still owns a workspace row. | Deletion fails / is blocked by `workspaces_owner_fk` (`ON DELETE RESTRICT`); workspace and owned records remain intact. | **NOT TESTED** |
| DEL-02 | Delete User A's owned workspace(s), then retry deleting User A. | User deletion succeeds cleanly once no owned workspaces remain. | **NOT TESTED** |

---

## 5. Remaining Link-Table Cascade Tests

Previously validated: `projects -> project_objectives` and `workspaces -> projects` cascades. The tests below verify the remaining `ON DELETE CASCADE` chains (run in a rolled-back transaction or with disposable test rows).

| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| CAS-01 | Delete a `knowledge_entries` row linked in both `topic_knowledge_links` and `project_knowledge_links`. | Matching link rows in both tables are deleted; the linked `learning_topics` and `projects` rows remain intact. | **NOT TESTED** |
| CAS-02 | Delete a `learning_topics` row linked in `topic_knowledge_links`. | Matching `topic_knowledge_links` rows are deleted; the linked `knowledge_entries` row remains intact. | **NOT TESTED** |
| CAS-03 | Delete a `learning_paths` row that has child `learning_topics` (with `topic_knowledge_links`) and `project_learning_path_links`. | Child `learning_topics`, their `topic_knowledge_links`, and matching `project_learning_path_links` are all deleted; linked `projects` and `knowledge_entries` remain intact. | **NOT TESTED** |
| CAS-04 | Delete a `projects` row linked in `project_knowledge_links` and `project_learning_path_links`. | Matching link rows in both tables are deleted; linked `knowledge_entries` and `learning_paths` remain intact. | **NOT TESTED** |

---

## 6. Remaining Knowledge Vault `CHECK` Constraint Tests

Previously validated: invalid `projects.status` and negative `project_objectives.position`. Test every remaining constraint on `public.knowledge_entries` (defined in [`docs/database/schema.sql`](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql#L97-L157)).

| ID | Constraint Name | Test Case | Expected Result | Status |
| --- | --- | --- | --- | --- |
| CHK-01 | `knowledge_entries_type_valid` | Insert entry with invalid `type` (e.g. `'article'`). | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-02 | `knowledge_entries_note_concept_content_required` | Insert `'note'` or `'concept'` with blank/whitespace `content`. | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-03 | `knowledge_entries_resource_type_valid` | Insert `'resource'` with invalid `resource_type` (e.g. `'book'`). | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-04 | `knowledge_entries_resource_fields_check` | Insert `'resource'` with missing `url`, non-`http(s)` URL (e.g. `javascript:alert(1)` or `ftp://...`), URL with whitespace, or missing `resource_type`. | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-05 | `knowledge_entries_resource_fields_check` | Insert valid `'resource'` (`https://example.com`, `resource_type = 'documentation'`, empty `content`). | Accepted (proves `content` is optional for resources). | **NOT TESTED** |
| CHK-06 | `knowledge_entries_resource_fields_check` | Insert `'note'`, `'concept'`, or `'snippet'` with non-NULL `url` or `resource_type`. | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-07 | `knowledge_entries_language_valid` | Insert `'snippet'` with unsupported `language` (e.g. `'cobol'`). | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-08 | `knowledge_entries_snippet_fields_check` | Insert `'snippet'` with missing `language`, missing `code`, or whitespace-only `code`. | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-09 | `knowledge_entries_snippet_fields_check` | Insert valid `'snippet'` (`language = 'javascript'`, non-blank `code`, empty `content`). | Accepted. | **NOT TESTED** |
| CHK-10 | `knowledge_entries_snippet_fields_check` | Insert `'note'`, `'concept'`, or `'resource'` with non-NULL `language` or `code`. | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-11 | `knowledge_entries_concept_topics_check` | Insert `'note'`, `'resource'`, or `'snippet'` with non-empty `related_topics` (e.g. `ARRAY['react']`). | Rejected with `check_violation` (`23514`). | **NOT TESTED** |
| CHK-12 | `knowledge_entries_concept_topics_check` | Insert `'concept'` with non-empty `related_topics` and non-blank `content`. | Accepted. | **NOT TESTED** |

---

## Cleanup & Phase 9.5 Exit Criteria

- [ ] All tests above executed on `daymark-staging` with recorded pass/fail evidence.
- [ ] All temporary workspaces, domain/link rows, and throwaway Auth users (User A, User B) deleted.
- [ ] Update [`docs/database/supabase-integration-plan.md`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-integration-plan.md), [`docs/database/supabase-rls.sql`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql), and [`docs/database/grants.sql`](file:///c:/Users/sanch/Daymark-/docs/database/grants.sql) only after runtime results are verified.
