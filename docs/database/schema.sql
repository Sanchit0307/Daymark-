-- =============================================================================
-- Daymark — PostgreSQL Schema Draft (Phase 9.3)
-- =============================================================================
-- Status: DESIGN DRAFT ONLY — NOT deployed to a live Supabase project.
-- Target: PostgreSQL 15+ (compatible with Supabase PostgreSQL).
--
-- Prerequisites for plain PostgreSQL:
--   - Uses built-in gen_random_uuid() (PostgreSQL 13+). No extensions required.
--   - owner_id on workspaces is nullable UUID so the schema executes cleanly
--     without Supabase's auth.users table.
--
-- Supabase-specific integration (maintained in separate SQL files):
--   - docs/database/supabase-rls.sql — owner_id NOT NULL + auth.users FK
--     (ON DELETE RESTRICT), ENABLE ROW LEVEL SECURITY, and all 36 policies.
--   - docs/database/grants.sql       — explicit table/view GRANTs, PUBLIC/anon
--     REVOKEs, and ALTER DEFAULT PRIVILEGES.
--   Execution order: schema.sql -> supabase-rls.sql -> grants.sql.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- Utility: automatic updated_at timestamp trigger
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 1. workspaces
-- -----------------------------------------------------------------------------
CREATE TABLE workspaces (
  id         TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name       TEXT        NOT NULL,
  owner_id   UUID        NULL, -- Future FK -> auth.users(id) when Supabase Auth is enabled
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT workspaces_id_not_blank   CHECK (length(btrim(id)) > 0),
  CONSTRAINT workspaces_name_not_blank CHECK (length(btrim(name)) > 0),
  CONSTRAINT workspaces_name_max_len   CHECK (char_length(name) <= 120)
);

CREATE INDEX idx_workspaces_owner_id
  ON workspaces (owner_id)
  WHERE owner_id IS NOT NULL;

CREATE TRIGGER trg_workspaces_updated_at
  BEFORE UPDATE ON workspaces
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. knowledge_entries
-- -----------------------------------------------------------------------------
-- Uses nullable type-specific columns + conditional CHECK constraints rather
-- than JSONB metadata so PostgreSQL strictly enforces each discriminator type.
-- -----------------------------------------------------------------------------
CREATE TABLE knowledge_entries (
  id             TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  workspace_id   TEXT        NOT NULL,
  title          TEXT        NOT NULL,
  type           TEXT        NOT NULL,
  content        TEXT        NOT NULL DEFAULT '',
  tags           TEXT[]      NOT NULL DEFAULT '{}'::text[],

  -- Concept-specific (optional)
  related_topics TEXT[]      NOT NULL DEFAULT '{}'::text[],

  -- Resource-specific (required when type = 'resource', NULL otherwise)
  url            TEXT        NULL,
  resource_type  TEXT        NULL,

  -- Code snippet-specific (required when type = 'snippet', NULL otherwise)
  language       TEXT        NULL,
  code           TEXT        NULL,

  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT knowledge_entries_workspace_fk
    FOREIGN KEY (workspace_id)
    REFERENCES workspaces (id)
    ON DELETE CASCADE,

  -- Required target for composite FKs preventing cross-workspace linking
  CONSTRAINT knowledge_entries_workspace_id_uq
    UNIQUE (workspace_id, id),

  CONSTRAINT knowledge_entries_id_not_blank
    CHECK (length(btrim(id)) > 0),

  CONSTRAINT knowledge_entries_title_valid
    CHECK (length(btrim(title)) > 0 AND char_length(title) <= 140),

  CONSTRAINT knowledge_entries_type_valid
    CHECK (type IN ('note', 'concept', 'resource', 'snippet')),

  CONSTRAINT knowledge_entries_note_concept_content_required
    CHECK (
      type NOT IN ('note', 'concept')
      OR length(btrim(content)) > 0
    ),

  CONSTRAINT knowledge_entries_resource_type_valid
    CHECK (
      resource_type IS NULL
      OR resource_type IN ('documentation', 'article', 'tutorial', 'video', 'other')
    ),

  CONSTRAINT knowledge_entries_resource_fields_check
    CHECK (
      (
        type = 'resource'
        AND url IS NOT NULL
        AND url ~* '^https?://\S+$'
        AND resource_type IS NOT NULL
      )
      OR (
        type <> 'resource'
        AND url IS NULL
        AND resource_type IS NULL
      )
    ),

  CONSTRAINT knowledge_entries_language_valid
    CHECK (
      language IS NULL
      OR language IN (
        'javascript', 'jsx', 'python', 'html', 'css',
        'sql', 'bash', 'json', 'markdown', 'go', 'rust', 'other'
      )
    ),

  CONSTRAINT knowledge_entries_snippet_fields_check
    CHECK (
      (
        type = 'snippet'
        AND language IS NOT NULL
        AND code IS NOT NULL
        AND length(btrim(code)) > 0
      )
      OR (
        type <> 'snippet'
        AND language IS NULL
        AND code IS NULL
      )
    ),

  CONSTRAINT knowledge_entries_concept_topics_check
    CHECK (
      type = 'concept'
      OR cardinality(related_topics) = 0
    )
);

CREATE INDEX idx_knowledge_entries_workspace_updated
  ON knowledge_entries (workspace_id, updated_at DESC);

CREATE INDEX idx_knowledge_entries_workspace_type_updated
  ON knowledge_entries (workspace_id, type, updated_at DESC);

CREATE INDEX idx_knowledge_entries_tags_gin
  ON knowledge_entries USING GIN (tags);

CREATE TRIGGER trg_knowledge_entries_updated_at
  BEFORE UPDATE ON knowledge_entries
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. learning_paths
-- -----------------------------------------------------------------------------
-- Status and progress are intentionally NOT stored on this table.
-- They are derived dynamically from learning_topics via the
-- learning_path_progress view to guarantee a single source of truth.
-- -----------------------------------------------------------------------------
CREATE TABLE learning_paths (
  id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  workspace_id TEXT        NOT NULL,
  title        TEXT        NOT NULL,
  description  TEXT        NOT NULL DEFAULT '',
  goal         TEXT        NOT NULL DEFAULT '',
  target_date  DATE        NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT learning_paths_workspace_fk
    FOREIGN KEY (workspace_id)
    REFERENCES workspaces (id)
    ON DELETE CASCADE,

  CONSTRAINT learning_paths_workspace_id_uq
    UNIQUE (workspace_id, id),

  CONSTRAINT learning_paths_id_not_blank
    CHECK (length(btrim(id)) > 0),

  CONSTRAINT learning_paths_title_valid
    CHECK (length(btrim(title)) > 0 AND char_length(title) <= 120)
);

CREATE INDEX idx_learning_paths_workspace_updated
  ON learning_paths (workspace_id, updated_at DESC);

CREATE TRIGGER trg_learning_paths_updated_at
  BEFORE UPDATE ON learning_paths
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. learning_topics
-- -----------------------------------------------------------------------------
CREATE TABLE learning_topics (
  id               TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  workspace_id     TEXT        NOT NULL,
  learning_path_id TEXT        NOT NULL,
  title            TEXT        NOT NULL,
  description      TEXT        NOT NULL DEFAULT '',
  status           TEXT        NOT NULL DEFAULT 'not-started',
  position         INTEGER     NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT learning_topics_workspace_fk
    FOREIGN KEY (workspace_id)
    REFERENCES workspaces (id)
    ON DELETE CASCADE,

  -- Composite FK guarantees parent learning_path belongs to the SAME workspace
  CONSTRAINT learning_topics_path_fk
    FOREIGN KEY (workspace_id, learning_path_id)
    REFERENCES learning_paths (workspace_id, id)
    ON DELETE CASCADE,

  CONSTRAINT learning_topics_workspace_id_uq
    UNIQUE (workspace_id, id),

  CONSTRAINT learning_topics_id_not_blank
    CHECK (length(btrim(id)) > 0),

  CONSTRAINT learning_topics_title_valid
    CHECK (length(btrim(title)) > 0 AND char_length(title) <= 140),

  CONSTRAINT learning_topics_status_valid
    CHECK (status IN ('not-started', 'in-progress', 'completed')),

  CONSTRAINT learning_topics_position_non_negative
    CHECK (position >= 0)
);

CREATE INDEX idx_learning_topics_path_position
  ON learning_topics (workspace_id, learning_path_id, position ASC, created_at ASC);

CREATE INDEX idx_learning_topics_workspace_status_updated
  ON learning_topics (workspace_id, status, updated_at DESC);

CREATE TRIGGER trg_learning_topics_updated_at
  BEFORE UPDATE ON learning_topics
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. projects
-- -----------------------------------------------------------------------------
CREATE TABLE projects (
  id            TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  workspace_id  TEXT        NOT NULL,
  name          TEXT        NOT NULL,
  description   TEXT        NOT NULL DEFAULT '',
  status        TEXT        NOT NULL DEFAULT 'planning',
  technologies  TEXT[]      NOT NULL DEFAULT '{}'::text[],
  documentation TEXT        NOT NULL DEFAULT '',
  start_date    DATE        NULL,
  target_date   DATE        NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT projects_workspace_fk
    FOREIGN KEY (workspace_id)
    REFERENCES workspaces (id)
    ON DELETE CASCADE,

  CONSTRAINT projects_workspace_id_uq
    UNIQUE (workspace_id, id),

  CONSTRAINT projects_id_not_blank
    CHECK (length(btrim(id)) > 0),

  CONSTRAINT projects_name_valid
    CHECK (length(btrim(name)) > 0 AND char_length(name) <= 120),

  CONSTRAINT projects_status_valid
    CHECK (status IN ('planning', 'in-progress', 'completed', 'archived')),

  CONSTRAINT projects_date_range_valid
    CHECK (
      start_date IS NULL
      OR target_date IS NULL
      OR target_date >= start_date
    )
);

CREATE INDEX idx_projects_workspace_updated
  ON projects (workspace_id, updated_at DESC);

CREATE INDEX idx_projects_workspace_status_updated
  ON projects (workspace_id, status, updated_at DESC);

CREATE INDEX idx_projects_technologies_gin
  ON projects USING GIN (technologies);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. project_objectives
-- -----------------------------------------------------------------------------
CREATE TABLE project_objectives (
  id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  workspace_id TEXT        NOT NULL,
  project_id   TEXT        NOT NULL,
  title        TEXT        NOT NULL,
  completed    BOOLEAN     NOT NULL DEFAULT false,
  position     INTEGER     NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT project_objectives_workspace_fk
    FOREIGN KEY (workspace_id)
    REFERENCES workspaces (id)
    ON DELETE CASCADE,

  -- Composite FK guarantees parent project belongs to the SAME workspace
  CONSTRAINT project_objectives_project_fk
    FOREIGN KEY (workspace_id, project_id)
    REFERENCES projects (workspace_id, id)
    ON DELETE CASCADE,

  CONSTRAINT project_objectives_id_not_blank
    CHECK (length(btrim(id)) > 0),

  CONSTRAINT project_objectives_title_valid
    CHECK (length(btrim(title)) > 0 AND char_length(title) <= 200),

  CONSTRAINT project_objectives_position_non_negative
    CHECK (position >= 0)
);

CREATE INDEX idx_project_objectives_project_position
  ON project_objectives (workspace_id, project_id, position ASC, created_at ASC);

CREATE TRIGGER trg_project_objectives_updated_at
  BEFORE UPDATE ON project_objectives
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. topic_knowledge_links (learning_topics <-> knowledge_entries)
-- -----------------------------------------------------------------------------
CREATE TABLE topic_knowledge_links (
  workspace_id TEXT        NOT NULL,
  topic_id     TEXT        NOT NULL,
  entry_id     TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT topic_knowledge_links_pk
    PRIMARY KEY (workspace_id, topic_id, entry_id),

  CONSTRAINT topic_knowledge_links_topic_fk
    FOREIGN KEY (workspace_id, topic_id)
    REFERENCES learning_topics (workspace_id, id)
    ON DELETE CASCADE,

  CONSTRAINT topic_knowledge_links_entry_fk
    FOREIGN KEY (workspace_id, entry_id)
    REFERENCES knowledge_entries (workspace_id, id)
    ON DELETE CASCADE
);

-- Reverse lookup: find topics referencing a given Knowledge Vault entry
-- and speed up ON DELETE CASCADE when deleting an entry.
CREATE INDEX idx_topic_knowledge_links_entry
  ON topic_knowledge_links (workspace_id, entry_id);

-- -----------------------------------------------------------------------------
-- 8. project_knowledge_links (projects <-> knowledge_entries)
-- -----------------------------------------------------------------------------
CREATE TABLE project_knowledge_links (
  workspace_id TEXT        NOT NULL,
  project_id   TEXT        NOT NULL,
  entry_id     TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT project_knowledge_links_pk
    PRIMARY KEY (workspace_id, project_id, entry_id),

  CONSTRAINT project_knowledge_links_project_fk
    FOREIGN KEY (workspace_id, project_id)
    REFERENCES projects (workspace_id, id)
    ON DELETE CASCADE,

  CONSTRAINT project_knowledge_links_entry_fk
    FOREIGN KEY (workspace_id, entry_id)
    REFERENCES knowledge_entries (workspace_id, id)
    ON DELETE CASCADE
);

CREATE INDEX idx_project_knowledge_links_entry
  ON project_knowledge_links (workspace_id, entry_id);

-- -----------------------------------------------------------------------------
-- 9. project_learning_path_links (projects <-> learning_paths)
-- -----------------------------------------------------------------------------
CREATE TABLE project_learning_path_links (
  workspace_id     TEXT        NOT NULL,
  project_id       TEXT        NOT NULL,
  learning_path_id TEXT        NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT project_learning_path_links_pk
    PRIMARY KEY (workspace_id, project_id, learning_path_id),

  CONSTRAINT project_learning_path_links_project_fk
    FOREIGN KEY (workspace_id, project_id)
    REFERENCES projects (workspace_id, id)
    ON DELETE CASCADE,

  CONSTRAINT project_learning_path_links_path_fk
    FOREIGN KEY (workspace_id, learning_path_id)
    REFERENCES learning_paths (workspace_id, id)
    ON DELETE CASCADE
);

CREATE INDEX idx_project_learning_path_links_path
  ON project_learning_path_links (workspace_id, learning_path_id);

-- -----------------------------------------------------------------------------
-- Derived Views (PostgreSQL 15+ security_invoker respects caller RLS)
-- -----------------------------------------------------------------------------

-- Mirrors src/lib/learningHubUtils.js: deriveLearningPathStatus() + calculateProgress()
CREATE VIEW learning_path_progress
WITH (security_invoker = true)
AS
SELECT
  lp.id,
  lp.workspace_id,
  lp.title,
  lp.description,
  lp.goal,
  lp.target_date,
  lp.created_at,
  lp.updated_at,
  COUNT(lt.id)::integer AS total_topics,
  COUNT(lt.id) FILTER (WHERE lt.status = 'completed')::integer AS completed_topics,
  COUNT(lt.id) FILTER (WHERE lt.status = 'in-progress')::integer AS in_progress_topics,
  COUNT(lt.id) FILTER (WHERE lt.status = 'not-started')::integer AS not_started_topics,
  CASE
    WHEN COUNT(lt.id) = 0 THEN 0
    ELSE ROUND(
      (COUNT(lt.id) FILTER (WHERE lt.status = 'completed')::numeric / COUNT(lt.id)::numeric) * 100
    )::integer
  END AS completion_percentage,
  CASE
    WHEN COUNT(lt.id) = 0 THEN 'not-started'
    WHEN COUNT(lt.id) FILTER (WHERE lt.status = 'completed') = COUNT(lt.id) THEN 'completed'
    WHEN COUNT(lt.id) FILTER (WHERE lt.status IN ('in-progress', 'completed')) > 0 THEN 'in-progress'
    ELSE 'not-started'
  END AS derived_status
FROM learning_paths lp
LEFT JOIN learning_topics lt
  ON lt.workspace_id = lp.workspace_id
 AND lt.learning_path_id = lp.id
GROUP BY lp.id;

-- Mirrors src/lib/projectsUtils.js: calculateObjectiveProgress()
CREATE VIEW project_objective_progress
WITH (security_invoker = true)
AS
SELECT
  p.id AS project_id,
  p.workspace_id,
  COUNT(po.id)::integer AS total_objectives,
  COUNT(po.id) FILTER (WHERE po.completed)::integer AS completed_objectives,
  CASE
    WHEN COUNT(po.id) = 0 THEN 0
    ELSE ROUND(
      (COUNT(po.id) FILTER (WHERE po.completed)::numeric / COUNT(po.id)::numeric) * 100
    )::integer
  END AS completion_percentage
FROM projects p
LEFT JOIN project_objectives po
  ON po.workspace_id = p.workspace_id
 AND po.project_id = p.id
GROUP BY p.id, p.workspace_id;

COMMIT;

-- =============================================================================
-- Supabase Auth & Row Level Security (RLS)
-- =============================================================================
-- Intentionally kept OUT of this generic PostgreSQL schema.
-- See docs/database/supabase-rls.sql for the complete Supabase-specific
-- migration (owner_id FK -> auth.users, NOT NULL enforcement prerequisite,
-- ENABLE ROW LEVEL SECURITY, and all SELECT/INSERT/UPDATE/DELETE policies).
-- Do NOT expose these tables to authenticated frontend clients until
-- supabase-rls.sql has been applied and verified on a staging database.
-- =============================================================================
