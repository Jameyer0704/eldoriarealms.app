-- 008: fix players-table drift that broke creating/joining a game.
--
-- (1) lib/db/schema.ts, lib/types.ts and many server actions reference
--     players.updated_at, but the live table never had it. Every
--     select().from(players), .returning(), and player UPDATE therefore failed
--     with: column "updated_at" does not exist. joinGameSession (step 2 of
--     creating a game) does select().from(players), so creating a game 500'd.
--
-- (2) players.player_name was NOT NULL in the database, but the schema treats it
--     as nullable and joinGameSession/createCharacter never set it (they set
--     character_name). The player INSERT would fail once (1) was fixed.

ALTER TABLE players ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE players ALTER COLUMN player_name DROP NOT NULL;

INSERT INTO schema_migrations (id)
VALUES ('008_fix_players_columns')
ON CONFLICT (id) DO NOTHING;
