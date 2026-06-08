-- 009: overhaul v2 foundation — additive only (no drops, no data loss).
--
-- Adds the columns needed to actually enforce 5e-style rules that were
-- previously only described in prose to the DM:
--   players: stored skill/save proficiencies, spell-slot tracking, conditions,
--            death-save progress, and pending ability-score-improvement points.
--   inventory: real item economy/metadata (value, weight, equip slot, rarity,
--              damage type, and weapon/armor properties).
-- Every column is nullable or has a safe default so existing rows are unaffected.

-- players ---------------------------------------------------------------------
ALTER TABLE players ADD COLUMN IF NOT EXISTS proficient_skills    jsonb   NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE players ADD COLUMN IF NOT EXISTS proficient_saves     jsonb   NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE players ADD COLUMN IF NOT EXISTS spell_slots          jsonb   NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE players ADD COLUMN IF NOT EXISTS spell_slots_max      jsonb   NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE players ADD COLUMN IF NOT EXISTS conditions           jsonb   NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE players ADD COLUMN IF NOT EXISTS death_save_successes integer NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS death_save_failures  integer NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS is_dying             boolean NOT NULL DEFAULT false;
ALTER TABLE players ADD COLUMN IF NOT EXISTS asi_points           integer NOT NULL DEFAULT 0;

-- inventory -------------------------------------------------------------------
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS value_gp     integer     NOT NULL DEFAULT 0;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS weight_lb    integer     NOT NULL DEFAULT 0;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS slot         varchar(20);
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS rarity       varchar(20);
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS damage_type  varchar(20);
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS properties   jsonb;

INSERT INTO schema_migrations (id)
VALUES ('009_overhaul_v2_foundation')
ON CONFLICT (id) DO NOTHING;
