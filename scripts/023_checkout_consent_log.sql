-- 023_checkout_consent_log.sql — per-checkout Terms consent audit trail.

CREATE TABLE IF NOT EXISTS checkout_consent_log (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  terms_version text NOT NULL,
  consented_at timestamp NOT NULL DEFAULT now(),
  offer_key text NOT NULL,
  price_label text NOT NULL,
  country_code text,
  withdrawal_waiver boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS checkout_consent_log_user_consented_idx
  ON checkout_consent_log (user_id, consented_at DESC);

INSERT INTO schema_migrations (id)
VALUES ('023_checkout_consent_log')
ON CONFLICT (id) DO NOTHING;