-- Part B: player keepsakes (scene captures) per campaign hero.

CREATE TABLE IF NOT EXISTS player_keepsakes (
  id text PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  title text NOT NULL,
  caption text,
  scene_key text,
  image_url text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_player_keepsakes_player ON player_keepsakes(player_id, created_at DESC);