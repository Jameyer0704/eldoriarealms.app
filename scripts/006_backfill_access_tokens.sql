-- Backfill opaque access tokens for rows created before the tokenized access migration.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

UPDATE game_sessions
SET invite_token = encode(gen_random_bytes(32), 'hex')
WHERE invite_token IS NULL;

UPDATE players
SET player_token = encode(gen_random_bytes(32), 'hex')
WHERE player_token IS NULL;

INSERT INTO schema_migrations (id)
VALUES ('006_backfill_access_tokens')
ON CONFLICT (id) DO NOTHING;
