-- =============================================================================
-- Daymark — Database Privileges & Grants (Phase 9.5)
-- =============================================================================
-- Status: EXECUTED & CATALOG-VERIFIED on daymark-staging (STAGING ONLY — NOT production).
--   - Staging verification passed: explicit grants/revokes verified across all
--     9 tables and 2 views; default privilege correction for postgres (Section 5)
--     was applied and verified (no production deployment performed).
--   - UNTESTED at runtime: live HTTP anon denial and authenticated view behaviour
--     under RLS via PostgREST.
--
-- Execution order (run strictly in this sequence on a clean staging DB):
--   1. docs/database/schema.sql
--   2. docs/database/supabase-rls.sql
--   3. docs/database/grants.sql   <-- this file
--
-- IMPORTANT SECURITY NOTES:
--   - Row Level Security (RLS) filters rows, but PostgreSQL GRANTS control
--     whether a role can access a schema, table, or view at all.
--   - This script intentionally does NOT revoke privileges globally from the
--     public schema to avoid breaking built-in Supabase roles or extensions.
--   - No privileges are granted on sensitive system schemas (auth, storage,
--     pg_catalog, etc.) or unrelated objects.
--
-- ALTER DEFAULT PRIVILEGES ASSUMPTION:
--   - ALTER DEFAULT PRIVILEGES IN SCHEMA public below applies ONLY to future
--     objects created by the SAME role that executes this script (for example,
--     postgres in the Supabase SQL Editor, or your dedicated migration role).
--   - If a different role creates future tables or views, run the equivalent
--     ALTER DEFAULT PRIVILEGES ... FOR ROLE <creator_role> statement using that
--     role (or as a superuser specifying FOR ROLE).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Schema USAGE (preserve access for authenticated role only)
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Revoke inappropriate PUBLIC and anon privileges on Daymark tables
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.workspaces,
  public.knowledge_entries,
  public.learning_paths,
  public.learning_topics,
  public.projects,
  public.project_objectives,
  public.topic_knowledge_links,
  public.project_knowledge_links,
  public.project_learning_path_links
FROM PUBLIC, anon;

-- -----------------------------------------------------------------------------
-- 3. Grant minimal DML privileges on Daymark tables to authenticated role
--    Explicitly excludes TRUNCATE, REFERENCES, and TRIGGER.
--    Note: First revoke any broader inherited privileges from authenticated.
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.workspaces,
  public.knowledge_entries,
  public.learning_paths,
  public.learning_topics,
  public.projects,
  public.project_objectives,
  public.topic_knowledge_links,
  public.project_knowledge_links,
  public.project_learning_path_links
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.workspaces,
  public.knowledge_entries,
  public.learning_paths,
  public.learning_topics,
  public.projects,
  public.project_objectives,
  public.topic_knowledge_links,
  public.project_knowledge_links,
  public.project_learning_path_links
TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. Progress views: SELECT only for authenticated; revoked from PUBLIC & anon
--    Both views remain WITH (security_invoker = true) so caller RLS applies.
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.learning_path_progress,
  public.project_objective_progress
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.learning_path_progress,
  public.project_objective_progress
TO authenticated;

-- -----------------------------------------------------------------------------
-- 5. Default privileges for future objects created by the executing role
--    Prevents newly created tables, views, or functions from automatically
--    exposing access to PUBLIC or anon before RLS and explicit grants are added.
-- -----------------------------------------------------------------------------
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon;

-- Restrict additional privileges on future tables created by postgres
-- so authenticated does not inherit TRUNCATE, REFERENCES, TRIGGER, or MAINTAIN.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES FROM authenticated;

COMMIT;
