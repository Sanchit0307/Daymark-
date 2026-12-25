# Daymark — Database Security Glossary

A concise, beginner-friendly reference for the PostgreSQL and Supabase security concepts used across Daymark's database files:

- [`docs/database/schema.sql`](file:///c:/Users/sanch/Daymark-/docs/database/schema.sql) — tables, composite foreign keys, triggers, and views
- [`docs/database/supabase-rls.sql`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-rls.sql) — ownership constraint, RLS enablement, and 36 policies
- [`docs/database/grants.sql`](file:///c:/Users/sanch/Daymark-/docs/database/grants.sql) — explicit `GRANT` / `REVOKE` rules and default privileges
- [`docs/database/supabase-integration-plan.md`](file:///c:/Users/sanch/Daymark-/docs/database/supabase-integration-plan.md) — planned Auth and migration architecture

> **Scope note:** Daymark's React app currently persists data in `localStorage`. Authentication and the Supabase repository adapter are planned for later phases; the SQL files above have been validated on `daymark-staging` only (not production), and runtime two-user Auth/RLS tests are still tracked in [`docs/database/phase-9.5-pending-tests.md`](file:///c:/Users/sanch/Daymark-/docs/database/phase-9.5-pending-tests.md).

---

## 1. PostgreSQL Row-Level Security (RLS)

**What it means:**
A PostgreSQL feature that filters which individual rows a database role can read, insert, update, or delete on a table. Once RLS is enabled on a table, access is **denied by default** until a policy explicitly permits it.

**Why Daymark uses it:**
All nine Daymark tables enforce workspace ownership at the database level so that future multi-user support cannot accidentally leak one user's notes, learning paths, topics, projects, objectives, or links to another user — even if a frontend bug omits a `WHERE` clause.

**Example** (from `docs/database/supabase-rls.sql`):
```sql
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
```

---

## 2. Supabase Auth and JWT

**What it means:**
Supabase Auth manages user accounts (stored in `auth.users`) and issues a **JSON Web Token (JWT)** when a user signs in. A JWT is a digitally signed token containing claims such as the user's ID and role. The client sends this token on API requests, and Supabase verifies its signature before PostgreSQL runs the query.

**Why Daymark needs it:**
Daymark does not implement authentication yet, but the database schema is designed so future Supabase Auth users own rows in `public.workspaces` via `owner_id`. Frontend code alone cannot be trusted to declare "who is logged in" — a verified JWT provides trusted identity to PostgreSQL.

**Example** (referencing Supabase Auth's `auth.users` table in `docs/database/supabase-rls.sql`):
```sql
ALTER TABLE public.workspaces
  ADD CONSTRAINT workspaces_owner_fk
  FOREIGN KEY (owner_id)
  REFERENCES auth.users (id)
  ON DELETE RESTRICT;
```

---

## 3. `auth.uid()`

**What it means:**
A built-in Supabase SQL helper function that returns the signed-in user's UUID from the verified request JWT (or `NULL` if no authenticated user JWT is present).

**Why Daymark uses it:**
Every ownership policy in `supabase-rls.sql` compares `workspaces.owner_id` against `auth.uid()`. Daymark wraps it as `(SELECT auth.uid())` so PostgreSQL can evaluate the JWT claim once per statement (`InitPlan`) instead of re-evaluating it for every row.

**Example** (from `docs/database/supabase-rls.sql`):
```sql
CREATE POLICY workspaces_select_own ON public.workspaces
  FOR SELECT
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));
```

---

## 4. PostgREST

**What it means:**
The open-source HTTP server that Supabase automatically runs in front of PostgreSQL. It converts REST requests (`GET`, `POST`, `PATCH`, `DELETE`) into SQL queries executed under the caller's database role (`anon` or `authenticated`), automatically enforcing PostgreSQL grants and RLS policies.

**Why Daymark needs it:**
When the planned Supabase repository adapter replaces direct `localStorage` calls for signed-in users, the browser will communicate with PostgreSQL through PostgREST using the publishable/`anon` key plus the user's JWT — without writing a separate custom REST backend. That makes tight PostgreSQL grants and RLS essential, because the database itself is the security boundary.

---

## 5. `USING` vs `WITH CHECK` Policies

**What it means:**
- `USING (...)` filters **existing** rows a query is allowed to see, modify, or delete (used on `SELECT`, `UPDATE`, and `DELETE`).
- `WITH CHECK (...)` validates the **new or resulting** row being written (used on `INSERT` and `UPDATE`).

**Why Daymark uses both:**
Without `WITH CHECK` on `UPDATE`, a user could read their own row (passing `USING`) and change its `owner_id` or `workspace_id` to someone else's workspace. All 9 `UPDATE` policies in `supabase-rls.sql` specify both clauses to block cross-workspace reassignment.

**Example** (from `docs/database/supabase-rls.sql`):
```sql
CREATE POLICY workspaces_update_own ON public.workspaces
  FOR UPDATE
  TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
```

---

## 6. `SECURITY INVOKER` vs `SECURITY DEFINER`

**What it means:**
- `SECURITY INVOKER` runs a view or function using the **caller's** permissions and RLS policies.
- `SECURITY DEFINER` runs a function using the **owner's** permissions (which can bypass RLS if owned by a privileged role like `postgres`).

**Why Daymark uses them:**
- Daymark's two progress views (`learning_path_progress` and `project_objective_progress`) use `WITH (security_invoker = true)` (a PostgreSQL 15+ feature) so querying a view still respects the caller's RLS policies and never leaks another user's counts or titles.
- Daymark does **not** currently define any `SECURITY DEFINER` functions. If a future transactional migration RPC uses `SECURITY DEFINER`, the integration plan requires verifying `auth.uid()` owns the target workspace, setting a safe `search_path`, and restricting `EXECUTE` privileges.

**Example** (from `docs/database/schema.sql`):
```sql
CREATE VIEW learning_path_progress
WITH (security_invoker = true)
AS
SELECT lp.id, lp.workspace_id, lp.title, COUNT(lt.id)::integer AS total_topics
FROM learning_paths lp
LEFT JOIN learning_topics lt
  ON lt.workspace_id = lp.workspace_id
 AND lt.learning_path_id = lp.id
GROUP BY lp.id;
```

---

## 7. Database Privileges vs RLS Policies

**What it means:**
PostgreSQL enforces security in two separate layers:
1. **Privileges (`GRANT` / `REVOKE`)** control *whether* a role can access a schema, table, or view and *which actions* (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, etc.) it may run at all.
2. **RLS policies** control *which rows* are visible or writable once the privilege check passes.

Both checks must pass. A policy never grants a missing privilege, and a privilege never bypasses an active RLS policy.

**Why Daymark uses both:**
`docs/database/grants.sql` removes all table/view access from `PUBLIC` and `anon`, grants `authenticated` only `SELECT, INSERT, UPDATE, DELETE` on the nine tables (excluding `TRUNCATE`, `REFERENCES`, and `TRIGGER`), and grants `SELECT` only on both progress views. `ALTER DEFAULT PRIVILEGES` prevents future tables created by `postgres` from exposing those extra privileges automatically.

**Example** (from `docs/database/grants.sql`):
```sql
REVOKE ALL ON TABLE
  public.learning_path_progress,
  public.project_objective_progress
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.learning_path_progress,
  public.project_objective_progress
TO authenticated;
```

---

## 8. Foreign Keys and `ON DELETE RESTRICT` vs `ON DELETE CASCADE`

**What it means:**
A **foreign key** requires a column (or set of columns) to match an existing row in another table, preserving referential integrity.
- `ON DELETE RESTRICT` **blocks** deleting a parent row if child rows still reference it.
- `ON DELETE CASCADE` **automatically deletes** child rows when their parent row is deleted.

**Why Daymark uses both:**
- **`ON DELETE RESTRICT`** protects `workspaces.owner_id -> auth.users(id)` so deleting an Auth user cannot silently wipe all of their Daymark workspaces and data. Users must export and remove/transfer owned workspaces first.
- **`ON DELETE CASCADE`** removes dependent child and link rows automatically (e.g., deleting a learning path deletes its topics; deleting a knowledge entry deletes its rows in `topic_knowledge_links` and `project_knowledge_links`), preventing dangling references.
- **Composite foreign keys** `(workspace_id, <parent_id>)` guarantee that a child or link row can only reference a parent in the **same workspace**.

**Example** (from `docs/database/schema.sql`):
```sql
CONSTRAINT learning_topics_path_fk
  FOREIGN KEY (workspace_id, learning_path_id)
  REFERENCES learning_paths (workspace_id, id)
  ON DELETE CASCADE
```

---

## 9. `search_path` and Why Securing It Matters

**What it means:**
`search_path` is the ordered list of PostgreSQL schemas searched when a SQL statement references an object name (like a table or function) without a schema prefix. If a function leaves `search_path` mutable, a caller who can create objects in an earlier schema could shadow a name and hijack what the function executes.

**Why Daymark uses it:**
Daymark's `set_updated_at()` trigger function sets `SET search_path = ''`, which forces PostgreSQL to resolve only built-in functions (like `now()`) or explicitly schema-qualified names. Adding this resolved Supabase Security Advisor's `function_search_path_mutable` warning on `daymark-staging`.

**Example** (from `docs/database/schema.sql`):
```sql
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

---

## 10. Anonymous (`anon`) vs `authenticated` Roles

**What it means:**
In Supabase, PostgREST switches every incoming HTTP request to one of two main client roles:
- `anon` — requests that carry only the publishable/`anon` key and **no** signed-in user JWT.
- `authenticated` — requests that carry a **valid** signed-in user JWT.

**Why Daymark separates them:**
Daymark's cloud workspace is strictly private user data, not public content. Accordingly:
- `docs/database/grants.sql` revokes all privileges on all 9 tables and 2 views from `PUBLIC` and `anon`, and grants `USAGE` on `public` plus table/view access only to `authenticated`.
- `docs/database/supabase-rls.sql` explicitly scopes all 36 policies with `TO authenticated`, ensuring `anon` requests never match a policy even if a table privilege were ever granted by mistake.

**Example** (from `docs/database/grants.sql` and `docs/database/supabase-rls.sql`):
```sql
GRANT USAGE ON SCHEMA public TO authenticated;

CREATE POLICY workspaces_select_own ON public.workspaces
  FOR SELECT
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));
```
