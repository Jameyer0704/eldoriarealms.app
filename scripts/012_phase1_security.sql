-- 012_phase1_security.sql — Phase 1: API abuse & revenue protection.
-- 1. ai_audit_log.kind distinguishes metered AI surfaces: turn | tts | image.
-- 2. ai_audit_log.session_id becomes nullable: TTS/image calls are not always
--    tied to a game session.
-- 3. rate_limits: Postgres-backed fixed-window counters (no external service).
-- 4. Index for the monthly quota count (user_id, created_at).

ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS kind varchar(20) NOT NULL DEFAULT 'turn';

ALTER TABLE ai_audit_log ALTER COLUMN session_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ai_audit_log_user_created
  ON ai_audit_log (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key text NOT NULL,
  window_start timestamp NOT NULL,
  count integer NOT NULL DEFAULT 1,
  PRIMARY KEY (key, window_start)
);

-- Backfill tracking rows for hand-applied migrations that predate this file's
-- convention, then register this migration.
INSERT INTO schema_migrations (id)
VALUES ('010_auth_billing'), ('011_user_roles'), ('012_phase1_security')
ON CONFLICT (id) DO NOTHING;
