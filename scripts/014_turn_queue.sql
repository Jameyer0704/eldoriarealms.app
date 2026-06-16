-- 014_turn_queue.sql — Phase 3: server-side multiplayer turn order.
-- current_turn_player_id points at the player whose action the DM will accept
-- next in multiplayer sessions (NULL = unclaimed / solo session).

ALTER TABLE game_sessions ADD COLUMN IF NOT EXISTS current_turn_player_id uuid;

ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_current_turn_player_id_fkey;
ALTER TABLE game_sessions ADD CONSTRAINT game_sessions_current_turn_player_id_fkey
  FOREIGN KEY (current_turn_player_id) REFERENCES players(id) ON DELETE SET NULL;

INSERT INTO schema_migrations (id)
VALUES ('014_turn_queue')
ON CONFLICT (id) DO NOTHING;
