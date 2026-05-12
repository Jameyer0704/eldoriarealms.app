-- Add dice_data column to game_events to store roll information
ALTER TABLE game_events ADD COLUMN IF NOT EXISTS dice_data JSONB;

-- Create index for faster dice roll queries
CREATE INDEX IF NOT EXISTS idx_game_events_dice ON game_events(session_id, event_type) WHERE event_type = 'dice_roll';
