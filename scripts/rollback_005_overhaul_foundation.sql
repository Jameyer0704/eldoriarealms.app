-- Rollback helper for the additive overhaul foundation.
-- This preserves core game data and only removes new audit/output tables.

DROP TABLE IF EXISTS ai_audit_log;
DROP TABLE IF EXISTS game_engine_outputs;

ALTER TABLE game_events DROP COLUMN IF EXISTS engine_output_id;
ALTER TABLE players DROP COLUMN IF EXISTS player_token;
ALTER TABLE players DROP COLUMN IF EXISTS user_id;
ALTER TABLE game_sessions DROP COLUMN IF EXISTS content_mode;
ALTER TABLE game_sessions DROP COLUMN IF EXISTS invite_token;
ALTER TABLE game_sessions DROP COLUMN IF EXISTS owner_user_id;

DELETE FROM schema_migrations WHERE id = '005_overhaul_foundation';

