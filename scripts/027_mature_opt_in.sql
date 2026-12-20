-- 027_mature_opt_in.sql — Mature Mode account opt-in, attestation audit, usage metrics.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "matureOptIn" boolean NOT NULL DEFAULT false;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "matureAttestedAt" timestamp;

CREATE TABLE IF NOT EXISTS explicit_attestation_audit (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  accepted_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  terms_version text NOT NULL,
  terms_text_hash text NOT NULL,
  content_policy_version text NOT NULL,
  content_policy_text_hash text NOT NULL,
  ip_hash text NOT NULL,
  user_agent text,
  checkbox_text text NOT NULL,
  dob_confirmed_adult boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS explicit_attestation_audit_user_accepted_idx
  ON explicit_attestation_audit (user_id, accepted_at DESC);

CREATE TABLE IF NOT EXISTS explicit_usage_daily (
  utc_day date PRIMARY KEY,
  explicit_turns integer NOT NULL DEFAULT 0,
  total_turns integer NOT NULL DEFAULT 0,
  explicit_page_views integer NOT NULL DEFAULT 0,
  total_page_views integer NOT NULL DEFAULT 0
);

ALTER TABLE explicit_attestation_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE explicit_usage_daily ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON explicit_attestation_audit TO eldoria_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON explicit_usage_daily TO eldoria_app;

DROP POLICY IF EXISTS eldoria_app_all ON explicit_attestation_audit;
CREATE POLICY eldoria_app_all ON explicit_attestation_audit
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS eldoria_app_all ON explicit_usage_daily;
CREATE POLICY eldoria_app_all ON explicit_usage_daily
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

INSERT INTO schema_migrations (id)
VALUES ('027_mature_opt_in')
ON CONFLICT (id) DO NOTHING;