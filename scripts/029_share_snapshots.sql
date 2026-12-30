-- 029_share_snapshots.sql — opt-in public story-moment snapshots.

CREATE TABLE IF NOT EXISTS share_snapshots (
  id text PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  turn_id text NOT NULL,
  scene_title text NOT NULL,
  scene_location text NOT NULL,
  narration_excerpt text NOT NULL,
  quoted_line text NOT NULL,
  hero_name text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at timestamp
);

CREATE UNIQUE INDEX IF NOT EXISTS share_snapshots_active_turn_uidx
  ON share_snapshots (session_id, turn_id)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS share_snapshots_owner_session_idx
  ON share_snapshots (owner_user_id, session_id);

ALTER TABLE share_snapshots ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON share_snapshots TO eldoria_app;

DROP POLICY IF EXISTS eldoria_app_all ON share_snapshots;
CREATE POLICY eldoria_app_all ON share_snapshots
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

INSERT INTO schema_migrations (id)
VALUES ('029_share_snapshots')
ON CONFLICT (id) DO NOTHING;
