-- 013_data_integrity.sql — Phase 2: foreign keys, orphan cleanup, constraints,
-- schema-drift resolution. Idempotent: constraints are dropped and recreated.
--
-- NOTE for the statement splitter in apply-sql-migration.mjs: no DO blocks or
-- dollar-quoted bodies in this file — plain statements only.

-- ── 1. Schema drift: drop dormant world tables ──────────────────────────────
-- world_locations/npcs/quests/world_state (migration 002) and story_progress
-- (migration 001) were never wired into Drizzle or the app; world generation
-- is handled inline by the AI DM (app/actions/world-generation-actions.ts is
-- stubs). Dropping deliberately per IMPROVEMENT_PLAN Phase 2 / Phase 10.
DROP TABLE IF EXISTS world_locations;
DROP TABLE IF EXISTS npcs;
DROP TABLE IF EXISTS quests;
DROP TABLE IF EXISTS world_state;
DROP TABLE IF EXISTS story_progress;

-- ── 2. Orphan cleanup (must precede FK creation) ────────────────────────────
DELETE FROM inventory WHERE player_id IS NOT NULL
  AND player_id NOT IN (SELECT id FROM players);
DELETE FROM players WHERE session_id IS NULL
  OR session_id NOT IN (SELECT id FROM game_sessions);
DELETE FROM players WHERE user_id IS NOT NULL
  AND user_id NOT IN (SELECT id FROM "user");
DELETE FROM game_events WHERE session_id NOT IN (SELECT id FROM game_sessions);
DELETE FROM game_engine_outputs WHERE session_id NOT IN (SELECT id FROM game_sessions);
-- ai_audit_log rows are quota/cost history: detach, never delete.
UPDATE ai_audit_log SET session_id = NULL
  WHERE session_id IS NOT NULL AND session_id NOT IN (SELECT id FROM game_sessions);
UPDATE ai_audit_log SET player_id = NULL
  WHERE player_id IS NOT NULL AND player_id NOT IN (SELECT id FROM players);
UPDATE ai_audit_log SET user_id = NULL
  WHERE user_id IS NOT NULL AND user_id NOT IN (SELECT id FROM "user");
-- Sessions owned by users that no longer exist (children cascade later;
-- delete children explicitly first since FKs may not exist yet).
DELETE FROM game_events WHERE session_id IN
  (SELECT id FROM game_sessions WHERE owner_user_id NOT IN (SELECT id FROM "user"));
DELETE FROM game_engine_outputs WHERE session_id IN
  (SELECT id FROM game_sessions WHERE owner_user_id NOT IN (SELECT id FROM "user"));
DELETE FROM inventory WHERE player_id IN
  (SELECT p.id FROM players p JOIN game_sessions s ON p.session_id = s.id
   WHERE s.owner_user_id NOT IN (SELECT id FROM "user"));
DELETE FROM players WHERE session_id IN
  (SELECT id FROM game_sessions WHERE owner_user_id NOT IN (SELECT id FROM "user"));
DELETE FROM game_sessions WHERE owner_user_id NOT IN (SELECT id FROM "user");

-- ── 3. session_invites: align types with game_sessions and clean orphans ────
-- Drop the text default (gen_random_uuid()::text from migration 007) before the
-- type change — Postgres cannot auto-cast a text-expression default to uuid —
-- then restore a native uuid default. Idempotent: no-ops if already converted.
ALTER TABLE session_invites ALTER COLUMN id DROP DEFAULT;
ALTER TABLE session_invites ALTER COLUMN id TYPE uuid USING id::uuid;
ALTER TABLE session_invites ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE session_invites ALTER COLUMN session_id TYPE uuid USING session_id::uuid;
DELETE FROM session_invites WHERE session_id NOT IN (SELECT id FROM game_sessions);
DELETE FROM session_invites WHERE created_by_user_id NOT IN (SELECT id FROM "user");

-- ── 4. Foreign keys with explicit ON DELETE behavior ────────────────────────
-- players
ALTER TABLE players DROP CONSTRAINT IF EXISTS players_session_id_fkey;
ALTER TABLE players ALTER COLUMN session_id SET NOT NULL;
ALTER TABLE players ADD CONSTRAINT players_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE;
ALTER TABLE players DROP CONSTRAINT IF EXISTS players_user_id_fkey;
ALTER TABLE players ADD CONSTRAINT players_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE;

-- inventory
ALTER TABLE inventory DROP CONSTRAINT IF EXISTS inventory_player_id_fkey;
ALTER TABLE inventory ADD CONSTRAINT inventory_player_id_fkey
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE;

-- game_events
ALTER TABLE game_events DROP CONSTRAINT IF EXISTS game_events_session_id_fkey;
ALTER TABLE game_events ADD CONSTRAINT game_events_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE;
ALTER TABLE game_events DROP CONSTRAINT IF EXISTS game_events_player_id_fkey;
ALTER TABLE game_events ADD CONSTRAINT game_events_player_id_fkey
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL;

-- game_engine_outputs
ALTER TABLE game_engine_outputs DROP CONSTRAINT IF EXISTS game_engine_outputs_session_id_fkey;
ALTER TABLE game_engine_outputs ADD CONSTRAINT game_engine_outputs_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE;
ALTER TABLE game_engine_outputs DROP CONSTRAINT IF EXISTS game_engine_outputs_player_id_fkey;
ALTER TABLE game_engine_outputs ADD CONSTRAINT game_engine_outputs_player_id_fkey
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL;

-- ai_audit_log: SET NULL everywhere — usage history must survive deletion of
-- sessions/players/users, or deleting a game would refund quota (migration 005
-- had ON DELETE CASCADE on session_id; that was a quota-evasion hole).
ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_session_id_fkey;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE SET NULL;
ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_player_id_fkey;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_player_id_fkey
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL;
ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_user_id_fkey;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE SET NULL;

-- session_invites
ALTER TABLE session_invites DROP CONSTRAINT IF EXISTS session_invites_session_id_fkey;
ALTER TABLE session_invites ADD CONSTRAINT session_invites_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE;
ALTER TABLE session_invites DROP CONSTRAINT IF EXISTS session_invites_created_by_user_id_fkey;
ALTER TABLE session_invites ADD CONSTRAINT session_invites_created_by_user_id_fkey
  FOREIGN KEY (created_by_user_id) REFERENCES "user"(id) ON DELETE CASCADE;

-- game_sessions.owner_user_id
ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_owner_user_id_fkey;
ALTER TABLE game_sessions ALTER COLUMN owner_user_id SET NOT NULL;
ALTER TABLE game_sessions ADD CONSTRAINT game_sessions_owner_user_id_fkey
  FOREIGN KEY (owner_user_id) REFERENCES "user"(id) ON DELETE CASCADE;

-- ── 5. Uniqueness: one player row per user per session ──────────────────────
-- Dedupe first (keep the earliest row; ctid breaks created_at ties).
DELETE FROM players p USING players p2
  WHERE p.user_id IS NOT NULL
    AND p.user_id = p2.user_id
    AND p.session_id = p2.session_id
    AND (p.created_at > p2.created_at
         OR (p.created_at = p2.created_at AND p.ctid > p2.ctid));
CREATE UNIQUE INDEX IF NOT EXISTS idx_players_session_user
  ON players(session_id, user_id) WHERE user_id IS NOT NULL;

-- ── 6. Indexes (the rest exist from migrations 005/010) ─────────────────────
CREATE INDEX IF NOT EXISTS idx_session_invites_session ON session_invites(session_id);

-- ── 7. Migration bookkeeping: backfill pre-005 ids so apply-migrations.mjs
--      sees a complete ledger.
INSERT INTO schema_migrations (id)
VALUES ('001_create_tables'), ('002_add_world_tables'),
       ('003_add_character_fields'), ('004_add_dice_data_column'),
       ('013_data_integrity')
ON CONFLICT (id) DO NOTHING;
