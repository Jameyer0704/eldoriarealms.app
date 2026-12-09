-- Romantasy storytelling: structured memory per campaign + global generated art URLs.

ALTER TABLE game_sessions
  ADD COLUMN IF NOT EXISTS story_memory jsonb;

CREATE TABLE IF NOT EXISTS generated_art (
  asset_key text PRIMARY KEY,
  url text NOT NULL,
  model text,
  created_at timestamp NOT NULL DEFAULT now()
);