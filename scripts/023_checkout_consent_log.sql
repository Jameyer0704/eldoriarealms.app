-- 023_checkout_consent_log.sql — per-checkout Terms consent audit trail.

CREATE TABLE IF NOT EXISTS checkout_consent_log (
  id text PRIMARY KEY,
  user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  terms_version text NOT NULL,
  accepted_at timestamp NOT NULL DEFAULT now(),
  offer_key text NOT NULL,
  price_label text NOT NULL,
  country_code text,
  withdrawal_waiver boolean NOT NULL DEFAULT false,
  stripe_session_id text,
  ip_hash text NOT NULL
);

CREATE INDEX IF NOT EXISTS checkout_consent_log_user_accepted_idx
  ON checkout_consent_log (user_id, accepted_at DESC);

ALTER TABLE checkout_consent_log ENABLE ROW LEVEL SECURITY;

INSERT INTO schema_migrations (id)
VALUES ('023_checkout_consent_log')
ON CONFLICT (id) DO NOTHING;