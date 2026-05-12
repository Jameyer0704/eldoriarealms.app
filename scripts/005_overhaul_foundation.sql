-- Foundation for the original AI RPG overhaul.
-- Apply before deploying code that uses authenticated ownership or tokenized player joins.

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE game_sessions
  ADD COLUMN IF NOT EXISTS owner_user_id TEXT,
  ADD COLUMN IF NOT EXISTS invite_token TEXT,
  ADD COLUMN IF NOT EXISTS content_mode VARCHAR(50) DEFAULT 'standard';

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS user_id TEXT,
  ADD COLUMN IF NOT EXISTS player_token TEXT;

ALTER TABLE game_events
  ADD COLUMN IF NOT EXISTS engine_output_id UUID;

CREATE TABLE IF NOT EXISTS game_engine_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  content_mode VARCHAR(50) DEFAULT 'standard',
  narration TEXT NOT NULL,
  choices JSONB DEFAULT '[]'::jsonb,
  dice_request JSONB,
  mechanics JSONB DEFAULT '[]'::jsonb,
  safety_flags JSONB DEFAULT '[]'::jsonb,
  model_name TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  action_hash TEXT NOT NULL,
  content_mode VARCHAR(50) DEFAULT 'standard',
  model_name TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_owner ON game_sessions(owner_user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_game_sessions_invite_token ON game_sessions(invite_token) WHERE invite_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_players_user ON players(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_players_player_token ON players(player_token) WHERE player_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_game_events_cursor ON game_events(session_id, created_at, id);
CREATE INDEX IF NOT EXISTS idx_game_engine_outputs_session ON game_engine_outputs(session_id, created_at);

ALTER TABLE game_sessions
  DROP CONSTRAINT IF EXISTS game_sessions_status_check,
  ADD CONSTRAINT game_sessions_status_check CHECK (status IN ('waiting', 'playing', 'finished'));

ALTER TABLE game_sessions
  DROP CONSTRAINT IF EXISTS game_sessions_content_mode_check,
  ADD CONSTRAINT game_sessions_content_mode_check CHECK (content_mode IN ('standard', 'mature'));

ALTER TABLE game_sessions
  DROP CONSTRAINT IF EXISTS game_sessions_max_players_check,
  ADD CONSTRAINT game_sessions_max_players_check CHECK (max_players BETWEEN 1 AND 8);

ALTER TABLE players
  DROP CONSTRAINT IF EXISTS players_level_check,
  ADD CONSTRAINT players_level_check CHECK (level BETWEEN 1 AND 20);

ALTER TABLE players
  DROP CONSTRAINT IF EXISTS players_hit_points_check,
  ADD CONSTRAINT players_hit_points_check CHECK (hit_points >= 0 AND max_hit_points >= 1);

INSERT INTO schema_migrations (id)
VALUES ('005_overhaul_foundation')
ON CONFLICT (id) DO NOTHING;

