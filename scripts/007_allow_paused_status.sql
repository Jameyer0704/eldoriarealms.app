-- 007: allow 'paused' game status + ensure session_invites table exists.
--
-- pauseGame() sets game_sessions.status = 'paused', but migration 005 created a
-- CHECK constraint that only permitted ('waiting','playing','finished'), so pausing
-- a game failed at the database level. Widen the constraint to include 'paused'.

ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_status_check;
ALTER TABLE game_sessions ADD CONSTRAINT game_sessions_status_check
  CHECK (status IN ('waiting', 'playing', 'paused', 'finished'));

-- session_invites is defined in lib/db/schema.ts and used by game-actions.ts
-- (createSessionInvite / joinGameSessionWithInvite) but no earlier migration file
-- created it. Make the migration set self-consistent for fresh databases.
CREATE TABLE IF NOT EXISTS session_invites (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  session_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  invite_token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  max_uses INTEGER,
  current_uses INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_migrations (id)
VALUES ('007_allow_paused_status')
ON CONFLICT (id) DO NOTHING;
