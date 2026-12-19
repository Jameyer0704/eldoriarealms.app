-- 024_guest_play.sql — guest consent audit + hashed-IP daily turn caps.

CREATE TABLE IF NOT EXISTS guest_consent_log (
  id text PRIMARY KEY,
  guest_user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  terms_version text NOT NULL,
  privacy_version text NOT NULL,
  terms_text_hash text NOT NULL,
  accepted_at timestamp NOT NULL DEFAULT now(),
  ip_hash text NOT NULL,
  user_agent text,
  page_url text,
  checkbox_text text NOT NULL
);

CREATE INDEX IF NOT EXISTS guest_consent_log_guest_accepted_idx
  ON guest_consent_log (guest_user_id, accepted_at DESC);

CREATE TABLE IF NOT EXISTS guest_ip_turns (
  ip_hash text NOT NULL,
  utc_day date NOT NULL,
  turns integer NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, utc_day)
);

ALTER TABLE guest_consent_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_ip_turns ENABLE ROW LEVEL SECURITY;

INSERT INTO schema_migrations (id)
VALUES ('024_guest_play')
ON CONFLICT (id) DO NOTHING;