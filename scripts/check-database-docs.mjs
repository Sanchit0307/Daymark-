/**
 * Daymark — Static Database & Phase 9.5 Documentation Checker
 *
 * Usage:
 *   node scripts/check-database-docs.mjs
 *
 * Note:
 *   Performs offline static consistency checks only (no SQL execution, no
 *   Supabase connection, zero external dependencies). Passing these checks
 *   does NOT prove runtime database security, RLS isolation, or grant behaviour.
 */

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

const REQUIRED_FILES = [
  'docs/database/schema.sql',
  'docs/database/supabase-rls.sql',
  'docs/database/grants.sql',
  'docs/database/phase-9.5-pending-tests.md',
]

const EXPECTED_TABLES = [
  'workspaces',
  'knowledge_entries',
  'learning_paths',
  'learning_topics',
  'projects',
  'project_objectives',
  'topic_knowledge_links',
  'project_knowledge_links',
  'project_learning_path_links',
]

const EXPECTED_VIEWS = [
  'learning_path_progress',
  'project_objective_progress',
]

const EXPECTED_POLICY_COUNT = 36

const EXPECTED_TEST_CATEGORIES = [
  '## 1. Two-User Authenticated RLS Isolation Tests',
  '## 2. Authenticated Access to `security_invoker` Views',
  '## 3. Anonymous (`anon`) PostgREST Access-Denial Tests',
  '## 4. `auth.users` `ON DELETE RESTRICT` Runtime Test',
  '## 5. Remaining Link-Table Cascade Tests',
  '## 6. Remaining Knowledge Vault `CHECK` Constraint Tests',
]

const results = []

function record(passed, label, detail = '') {
  results.push({ passed, label, detail })
  const status = passed ? 'PASS' : 'FAIL'
  console.log(`[${status}] ${label}${detail ? ` — ${detail}` : ''}`)
}

function stripSqlComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '')
}

function readRepoFile(relativePath) {
  const fullPath = path.join(repoRoot, relativePath)
  if (!existsSync(fullPath)) {
    return null
  }
  return readFileSync(fullPath, 'utf8')
}

function checkSetMatches(expected, actual) {
  const expectedSet = new Set(expected)
  const actualSet = new Set(actual)
  const missing = expected.filter((item) => !actualSet.has(item))
  const extra = [...actualSet].filter((item) => !expectedSet.has(item))
  return { ok: missing.length === 0 && extra.length === 0, missing, extra }
}

function formatMismatch({ missing, extra }) {
  const parts = []
  if (missing.length > 0) parts.push(`missing: ${missing.join(', ')}`)
  if (extra.length > 0) parts.push(`unexpected: ${extra.join(', ')}`)
  return parts.join('; ')
}

// 1. Required files exist
const contents = new Map()
for (const file of REQUIRED_FILES) {
  const text = readRepoFile(file)
  const exists = text !== null
  record(exists, `File exists: ${file}`)
  if (exists) contents.set(file, text)
}

// 2. schema.sql tables and views
const schemaRaw = contents.get('docs/database/schema.sql')
if (schemaRaw !== undefined) {
  const schemaSql = stripSqlComments(schemaRaw)

  const tableMatches = [
    ...schemaSql.matchAll(
      /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\b/gi
    ),
  ].map((match) => match[1].toLowerCase())

  const tableCheck = checkSetMatches(EXPECTED_TABLES, tableMatches)
  record(
    tableCheck.ok && tableMatches.length === EXPECTED_TABLES.length,
    'schema.sql defines expected 9 tables',
    tableCheck.ok && tableMatches.length === EXPECTED_TABLES.length
      ? `${tableMatches.length}/${EXPECTED_TABLES.length} matched`
      : `found ${tableMatches.length} (${formatMismatch(tableCheck)})`
  )

  const viewMatches = [
    ...schemaSql.matchAll(
      /\bCREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+(?:public\.)?([a-z_][a-z0-9_]*)\b/gi
    ),
  ].map((match) => match[1].toLowerCase())

  const viewCheck = checkSetMatches(EXPECTED_VIEWS, viewMatches)
  record(
    viewCheck.ok && viewMatches.length === EXPECTED_VIEWS.length,
    'schema.sql defines expected 2 progress views',
    viewCheck.ok && viewMatches.length === EXPECTED_VIEWS.length
      ? `${viewMatches.length}/${EXPECTED_VIEWS.length} matched`
      : `found ${viewMatches.length} (${formatMismatch(viewCheck)})`
  )
} else {
  record(false, 'schema.sql defines expected 9 tables', 'file missing')
  record(false, 'schema.sql defines expected 2 progress views', 'file missing')
}

// 3. supabase-rls.sql policies and ENABLE ROW LEVEL SECURITY
const rlsRaw = contents.get('docs/database/supabase-rls.sql')
if (rlsRaw !== undefined) {
  const rlsSql = stripSqlComments(rlsRaw)

  const policyMatches = [
    ...rlsSql.matchAll(/\bCREATE\s+POLICY\s+([a-z_][a-z0-9_]*)\b/gi),
  ]

  record(
    policyMatches.length === EXPECTED_POLICY_COUNT,
    `supabase-rls.sql contains ${EXPECTED_POLICY_COUNT} CREATE POLICY statements`,
    `found ${policyMatches.length}`
  )

  const rlsEnabledTables = [
    ...rlsSql.matchAll(
      /\bALTER\s+TABLE\s+(?:public\.)?([a-z_][a-z0-9_]*)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY\b/gi
    ),
  ].map((match) => match[1].toLowerCase())

  const rlsCheck = checkSetMatches(EXPECTED_TABLES, rlsEnabledTables)
  record(
    rlsCheck.ok && rlsEnabledTables.length === EXPECTED_TABLES.length,
    'supabase-rls.sql enables RLS on all 9 tables',
    rlsCheck.ok && rlsEnabledTables.length === EXPECTED_TABLES.length
      ? `${rlsEnabledTables.length}/${EXPECTED_TABLES.length} matched`
      : `found ${rlsEnabledTables.length} (${formatMismatch(rlsCheck)})`
  )
} else {
  record(false, `supabase-rls.sql contains ${EXPECTED_POLICY_COUNT} CREATE POLICY statements`, 'file missing')
  record(false, 'supabase-rls.sql enables RLS on all 9 tables', 'file missing')
}

// 4. phase-9.5-pending-tests.md expected test categories
const pendingTests = contents.get('docs/database/phase-9.5-pending-tests.md')
if (pendingTests !== undefined) {
  const missingCategories = EXPECTED_TEST_CATEGORIES.filter(
    (heading) => !pendingTests.includes(heading)
  )
  record(
    missingCategories.length === 0,
    'phase-9.5-pending-tests.md contains all 6 expected test categories',
    missingCategories.length === 0
      ? `${EXPECTED_TEST_CATEGORIES.length}/${EXPECTED_TEST_CATEGORIES.length} matched`
      : `missing: ${missingCategories.join(' | ')}`
  )
} else {
  record(false, 'phase-9.5-pending-tests.md contains all 6 expected test categories', 'file missing')
}

const failedCount = results.filter((item) => !item.passed).length
const passedCount = results.length - failedCount

console.log('')
console.log(`Summary: ${passedCount}/${results.length} passed, ${failedCount} failed.`)
console.log('Note: Static checks only — they do not prove runtime database security or RLS enforcement.')

process.exitCode = failedCount > 0 ? 1 : 0
