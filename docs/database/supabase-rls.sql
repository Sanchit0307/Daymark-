-- =============================================================================
-- Daymark — Supabase Auth & Row Level Security (RLS) Migration (Phase 9.5)
-- =============================================================================
-- Status: EXECUTED & CATALOG-VERIFIED on daymark-staging (STAGING ONLY — NOT production).
--   - Staging verification passed: 9/9 tables have RLS enabled, 36/36 policies
--     exist and are scoped TO authenticated (no production deployment performed).
--   - UNTESTED at runtime: two-user authenticated RLS isolation, authenticated
--     view behaviour under RLS, live HTTP anon denial, and auth-user deletion
--     restriction (ON DELETE RESTRICT) runtime test.
--
-- IMPORTANT — INTENTIONALLY NON-IDEMPOTENT:
--   Execute this script ONLY ONCE on a clean staging database after schema.sql.
--   Re-running it will fail because ADD CONSTRAINT and CREATE POLICY statements
--   intentionally omit drop/if-exists guards so drift cannot be hidden silently.
--
-- Execution order (run strictly in this sequence):
--   1. docs/database/schema.sql
--   2. docs/database/supabase-rls.sql   <-- this file
--   3. docs/database/grants.sql
--
-- Prerequisites before running this file:
--   1. docs/database/schema.sql has been executed on a Supabase PostgreSQL 15+ DB.
--   2. Supabase Auth is enabled so auth.users and auth.uid() exist.
--   3. Zero rows exist in public.workspaces where owner_id IS NULL (backfill or
--      delete any manual test rows before applying NOT NULL below).
--   4. Do NOT expose any Daymark table to authenticated frontend clients until
--      both this file AND docs/database/grants.sql have been applied and
--      verified with two-user RLS deny tests.
--
-- AUTH USER DELETION POLICY (ON DELETE RESTRICT):
--   workspaces_owner_fk uses ON DELETE RESTRICT from auth.users(id).
--   Deleting an authenticated user is BLOCKED while that user still owns any
--   workspace row, preventing accidental permanent loss of all Daymark data.
--   Before account deletion, the application must guide the user through
--   exporting a backup and explicitly deleting (or transferring) their
--   workspaces.
--
-- POLICY HARDENING:
--   - All 36 policies are explicitly scoped TO authenticated.
--   - auth.uid() is wrapped in (SELECT auth.uid()) so PostgreSQL can evaluate
--     the JWT claim once per statement (InitPlan) rather than per row.
--   - Every UPDATE policy defines both USING and WITH CHECK.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Enforce valid ownership on authenticated cloud workspaces
-- -----------------------------------------------------------------------------
-- Fails safely if any unowned (owner_id IS NULL) workspace rows still exist.
ALTER TABLE public.workspaces
  ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE public.workspaces
  ADD CONSTRAINT workspaces_owner_fk
  FOREIGN KEY (owner_id)
  REFERENCES auth.users (id)
  ON DELETE RESTRICT;

-- -----------------------------------------------------------------------------
-- 2. Enable Row Level Security on all tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.workspaces                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_entries           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_topics             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_objectives          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_knowledge_links       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_knowledge_links     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_learning_path_links ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. workspaces policies (single-owner model)
-- -----------------------------------------------------------------------------
CREATE POLICY workspaces_select_own ON public.workspaces
  FOR SELECT
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE POLICY workspaces_insert_own ON public.workspaces
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY workspaces_update_own ON public.workspaces
  FOR UPDATE
  TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY workspaces_delete_own ON public.workspaces
  FOR DELETE
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- -----------------------------------------------------------------------------
-- 4. knowledge_entries policies
-- -----------------------------------------------------------------------------
CREATE POLICY knowledge_entries_select_own ON public.knowledge_entries
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY knowledge_entries_insert_own ON public.knowledge_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY knowledge_entries_update_own ON public.knowledge_entries
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY knowledge_entries_delete_own ON public.knowledge_entries
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 5. learning_paths policies
-- -----------------------------------------------------------------------------
CREATE POLICY learning_paths_select_own ON public.learning_paths
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_paths_insert_own ON public.learning_paths
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_paths_update_own ON public.learning_paths
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_paths_delete_own ON public.learning_paths
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 6. learning_topics policies
-- -----------------------------------------------------------------------------
CREATE POLICY learning_topics_select_own ON public.learning_topics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_topics_insert_own ON public.learning_topics
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_topics_update_own ON public.learning_topics
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY learning_topics_delete_own ON public.learning_topics
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 7. projects policies
-- -----------------------------------------------------------------------------
CREATE POLICY projects_select_own ON public.projects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY projects_insert_own ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY projects_update_own ON public.projects
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY projects_delete_own ON public.projects
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 8. project_objectives policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_objectives_select_own ON public.project_objectives
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_objectives_insert_own ON public.project_objectives
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_objectives_update_own ON public.project_objectives
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_objectives_delete_own ON public.project_objectives
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 9. topic_knowledge_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY topic_knowledge_links_select_own ON public.topic_knowledge_links
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY topic_knowledge_links_insert_own ON public.topic_knowledge_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY topic_knowledge_links_update_own ON public.topic_knowledge_links
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY topic_knowledge_links_delete_own ON public.topic_knowledge_links
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 10. project_knowledge_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_knowledge_links_select_own ON public.project_knowledge_links
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_knowledge_links_insert_own ON public.project_knowledge_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_knowledge_links_update_own ON public.project_knowledge_links
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_knowledge_links_delete_own ON public.project_knowledge_links
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 11. project_learning_path_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_learning_path_links_select_own ON public.project_learning_path_links
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_learning_path_links_insert_own ON public.project_learning_path_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_learning_path_links_update_own ON public.project_learning_path_links
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY project_learning_path_links_delete_own ON public.project_learning_path_links
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

COMMIT;
