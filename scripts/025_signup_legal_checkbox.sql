-- Store exact signup checkbox text shown at account creation (audit E5).
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "signupLegalCheckboxText" text;

INSERT INTO schema_migrations (id)
VALUES ('025_signup_legal_checkbox')
ON CONFLICT (id) DO NOTHING;