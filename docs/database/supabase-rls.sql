-- =============================================================================
-- Daymark — Supabase Auth & Row Level Security (RLS) Migration (Phase 9.3)
-- =============================================================================
-- Status: DESIGN DRAFT ONLY — NOT deployed to a live Supabase project.
--
-- Prerequisites before running this file:
--   1. Execute docs/database/schema.sql first on a Supabase PostgreSQL 15+ DB.
--   2. Supabase Auth must be enabled so auth.users and auth.uid() exist.
--   3. Backfill or remove any workspaces rows where owner_id IS NULL before
--      applying the NOT NULL constraint below.
--   4. Do NOT expose any Daymark table to authenticated frontend clients until
--      every ENABLE ROW LEVEL SECURITY statement and policy below is applied
--      and verified with cross-user deny tests.
--
-- DESTRUCTIVE DELETE WARNING:
--   workspaces_owner_fk below uses ON DELETE CASCADE from auth.users(id).
--   Deleting an authenticated Supabase user will PERMANENTLY delete ALL of
--   that user's workspaces and cascade-delete every knowledge entry, learning
--   path, topic, project, objective, and link row inside them.
--   See docs/database/schema-design.md (Section 7) for alternatives
--   (ON DELETE RESTRICT, ON DELETE SET NULL, soft-delete / export-first flow).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Enforce valid ownership on authenticated cloud workspaces
-- -----------------------------------------------------------------------------
-- Fails safely if any unowned (owner_id IS NULL) workspace rows still exist.
ALTER TABLE workspaces
  ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE workspaces
  ADD CONSTRAINT workspaces_owner_fk
  FOREIGN KEY (owner_id)
  REFERENCES auth.users (id)
  ON DELETE CASCADE;

-- -----------------------------------------------------------------------------
-- 2. Enable Row Level Security on all tables
-- -----------------------------------------------------------------------------
ALTER TABLE workspaces                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_entries           ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_paths              ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_topics             ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_objectives          ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_knowledge_links       ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_knowledge_links     ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_learning_path_links ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. workspaces policies (single-owner model)
-- -----------------------------------------------------------------------------
CREATE POLICY workspaces_select_own ON workspaces
  FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY workspaces_insert_own ON workspaces
  FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY workspaces_update_own ON workspaces
  FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY workspaces_delete_own ON workspaces
  FOR DELETE
  USING (owner_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 4. knowledge_entries policies
-- -----------------------------------------------------------------------------
CREATE POLICY knowledge_entries_select_own ON knowledge_entries
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY knowledge_entries_insert_own ON knowledge_entries
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY knowledge_entries_update_own ON knowledge_entries
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY knowledge_entries_delete_own ON knowledge_entries
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = knowledge_entries.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 5. learning_paths policies
-- -----------------------------------------------------------------------------
CREATE POLICY learning_paths_select_own ON learning_paths
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_paths_insert_own ON learning_paths
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_paths_update_own ON learning_paths
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_paths_delete_own ON learning_paths
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_paths.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 6. learning_topics policies
-- -----------------------------------------------------------------------------
CREATE POLICY learning_topics_select_own ON learning_topics
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_topics_insert_own ON learning_topics
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_topics_update_own ON learning_topics
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY learning_topics_delete_own ON learning_topics
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = learning_topics.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 7. projects policies
-- -----------------------------------------------------------------------------
CREATE POLICY projects_select_own ON projects
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY projects_insert_own ON projects
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY projects_update_own ON projects
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY projects_delete_own ON projects
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = projects.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 8. project_objectives policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_objectives_select_own ON project_objectives
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_objectives_insert_own ON project_objectives
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_objectives_update_own ON project_objectives
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_objectives_delete_own ON project_objectives
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_objectives.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 9. topic_knowledge_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY topic_knowledge_links_select_own ON topic_knowledge_links
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY topic_knowledge_links_insert_own ON topic_knowledge_links
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY topic_knowledge_links_update_own ON topic_knowledge_links
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY topic_knowledge_links_delete_own ON topic_knowledge_links
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = topic_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 10. project_knowledge_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_knowledge_links_select_own ON project_knowledge_links
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_knowledge_links_insert_own ON project_knowledge_links
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_knowledge_links_update_own ON project_knowledge_links
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_knowledge_links_delete_own ON project_knowledge_links
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_knowledge_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 11. project_learning_path_links policies
-- -----------------------------------------------------------------------------
CREATE POLICY project_learning_path_links_select_own ON project_learning_path_links
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_learning_path_links_insert_own ON project_learning_path_links
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_learning_path_links_update_own ON project_learning_path_links
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

CREATE POLICY project_learning_path_links_delete_own ON project_learning_path_links
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workspaces w
      WHERE w.id = project_learning_path_links.workspace_id
        AND w.owner_id = auth.uid()
    )
  );

COMMIT;
