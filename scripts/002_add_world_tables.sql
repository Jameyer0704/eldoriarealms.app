-- Add tables for dynamic world generation

-- World locations table
CREATE TABLE IF NOT EXISTS world_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL, -- 'village', 'dungeon', 'forest', 'castle', etc.
  description TEXT NOT NULL,
  level_range VARCHAR(20), -- e.g., '1-3', '5-8', etc.
  connected_to TEXT[], -- Array of location names this connects to
  discovered BOOLEAN DEFAULT FALSE,
  npcs TEXT[], -- Array of NPC names in this location
  available_quests TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- NPCs table
CREATE TABLE IF NOT EXISTS npcs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(100), -- 'shopkeeper', 'quest_giver', 'villain', etc.
  location VARCHAR(255),
  personality TEXT,
  dialogue_history TEXT[],
  is_hostile BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Quests table
CREATE TABLE IF NOT EXISTS quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  quest_giver VARCHAR(255),
  objectives TEXT[],
  rewards TEXT,
  status VARCHAR(50) DEFAULT 'available', -- 'available', 'active', 'completed', 'failed'
  location VARCHAR(255),
  level_requirement INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- World state table for campaign information
CREATE TABLE IF NOT EXISTS world_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES game_sessions(id) ON DELETE CASCADE UNIQUE,
  campaign_title VARCHAR(255) NOT NULL,
  campaign_theme TEXT NOT NULL,
  main_villain VARCHAR(255),
  villain_goal TEXT,
  world_history TEXT,
  current_threat TEXT,
  available_factions TEXT[],
  world_events TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_world_locations_session ON world_locations(session_id);
CREATE INDEX IF NOT EXISTS idx_npcs_session ON npcs(session_id);
CREATE INDEX IF NOT EXISTS idx_quests_session ON quests(session_id);
CREATE INDEX IF NOT EXISTS idx_world_state_session ON world_state(session_id);
