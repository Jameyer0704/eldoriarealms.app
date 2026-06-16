-- 016_identity.sql — Phase 5: account & identity maturity.

-- Server-side age gate: date of birth attested on the account. Mature mode
-- requires a signed-in account with a DOB >= 18 years ago.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "dateOfBirth" timestamp;

-- Invite-only multiplayer sessions (anti join-by-uuid griefing): when true,
-- joining requires a valid invite token.
ALTER TABLE game_sessions ADD COLUMN IF NOT EXISTS invite_only boolean NOT NULL DEFAULT false;

INSERT INTO schema_migrations (id)
VALUES ('016_identity')
ON CONFLICT (id) DO NOTHING;
