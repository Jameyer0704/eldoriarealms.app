-- Add new character fields for expanded character creation
ALTER TABLE players ADD COLUMN IF NOT EXISTS background TEXT;
ALTER TABLE players ADD COLUMN IF NOT EXISTS alignment TEXT;
ALTER TABLE players ADD COLUMN IF NOT EXISTS spells JSONB;
