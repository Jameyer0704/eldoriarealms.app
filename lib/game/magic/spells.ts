import type { RomanceStage } from "@/lib/game/bonds/types"
import type { MagicSchool, MagicStat } from "./schools"

export type SpellTier = 1 | 2 | 3

export interface SpellCost {
  slotLevel?: number
  threadPoints?: number
  duetNpcId?: string
  minStage?: RomanceStage
}

export interface SpellDef {
  id: string
  name: string
  school: MagicSchool
  tier: SpellTier
  cost: SpellCost
  dc: number
  stat: MagicStat
  sensory: string
  mechanical: string
  tags: string[]
  /** Duet spells require the linked NPC present in scene. */
  duet?: boolean
}

const TIER_DC: Record<SpellTier, number> = { 1: 11, 2: 14, 3: 17 }

function tierSpell(
  partial: Omit<SpellDef, "dc" | "cost"> & { cost?: SpellCost },
): SpellDef {
  const tier = partial.tier
  return {
    ...partial,
    dc: TIER_DC[tier],
    cost: partial.cost ?? { slotLevel: 1 },
  }
}

/** Catalog: no compulsion or love-potion spells (canon §1 hard rule). */
export const SPELL_CATALOG: SpellDef[] = [
  tierSpell({
    id: "sp_salt_veil",
    name: "Salt Veil",
    school: "tidecraft",
    tier: 1,
    stat: "wis",
    sensory: "Brine mist beads on your lashes; harbor bells muffled to a heartbeat.",
    mechanical: "Gain concealed movement; foes lose line of sight for 1 turn.",
    tags: ["stealth", "concealment"],
  }),
  tierSpell({
    id: "sp_current_pull",
    name: "Current Pull",
    school: "tidecraft",
    tier: 2,
    stat: "wis",
    sensory: "Invisible undertow tugs steel from careless hands.",
    mechanical: "Disarm or reposition one target within 30ft on a successful cast.",
    tags: ["control", "combat"],
  }),
  tierSpell({
    id: "sp_abyssal_undertow",
    name: "Abyssal Undertow",
    school: "tidecraft",
    tier: 3,
    stat: "wis",
    sensory: "Cold depths rise between you and the enemy like a second tide.",
    mechanical: "Boss control: restrain + heavy cold damage on fail.",
    tags: ["combat", "boss_counter", "cold"],
  }),
  tierSpell({
    id: "sp_astral_sight",
    name: "Astral Sight",
    school: "starweaving",
    tier: 1,
    stat: "int",
    sensory: "Silver threads trace hidden ink and doors the stone forgot.",
    mechanical: "Reveal hidden exits, secret ink, or concealed objects in scene.",
    tags: ["reveal", "investigation"],
  }),
  tierSpell({
    id: "sp_mirror_step",
    name: "Mirror Step",
    school: "starweaving",
    tier: 2,
    stat: "int",
    sensory: "Your reflection steps first; you arrive where it stood.",
    mechanical: "Teleport up to 30ft to a place you can see.",
    tags: ["movement"],
  }),
  tierSpell({
    id: "sp_shatter_erasure",
    name: "Shatter the Erasure",
    school: "starweaving",
    tier: 3,
    stat: "int",
    sensory: "Erased names flare gold along the ward's fracture lines.",
    mechanical: "Break Hollow Crown memory-wards for one scene.",
    tags: ["reveal", "boss_counter"],
  }),
  tierSpell({
    id: "sp_cinder_blade",
    name: "Cinder Blade",
    school: "emberforging",
    tier: 1,
    stat: "cha",
    sensory: "Heat crawls along the weapon edge like molten lace.",
    mechanical: "Weapon strikes deal +1d6 fire until end of encounter.",
    tags: ["combat", "buff"],
  }),
  tierSpell({
    id: "sp_forge_ward",
    name: "Forge Ward",
    school: "emberforging",
    tier: 2,
    stat: "cha",
    sensory: "A ring of ember-iron snaps shut around you.",
    mechanical: "Reaction: +2 AC against one attack.",
    tags: ["defense", "reaction"],
  }),
  tierSpell({
    id: "sp_heartfire_nova",
    name: "Heartfire Nova",
    school: "emberforging",
    tier: 3,
    stat: "cha",
    sensory: "A star of furnace-light blossoms and scars armor black.",
    mechanical: "Area fire blast; armored foes suffer melted AC penalty.",
    tags: ["combat", "area"],
  }),
  tierSpell({
    id: "sp_velvet_whisper",
    name: "Velvet Whisper",
    school: "veilcraft",
    tier: 1,
    stat: "cha",
    sensory: "Your voice arrives only in their ear, velvet-close.",
    mechanical: "Send a private message across the room; not coercion.",
    tags: ["social", "utility"],
  }),
  tierSpell({
    id: "sp_gilded_glamour",
    name: "Gilded Glamour",
    school: "veilcraft",
    tier: 2,
    stat: "cha",
    sensory: "Lantern-gold glamor dusts your smile—inviting, not commanding.",
    mechanical: "+2 Persuasion or Deception checks for 10 minutes.",
    tags: ["social", "buff"],
  }),
  tierSpell({
    id: "sp_shadow_cloak",
    name: "Shadow Cloak",
    school: "veilcraft",
    tier: 3,
    stat: "cha",
    sensory: "Shadows fold over you like silk drawn across a lantern.",
    mechanical: "Invisible in dim light or darkness until you attack or cast.",
    tags: ["stealth"],
  }),
  tierSpell({
    id: "sp_vow_shielding",
    name: "Vow of Shielding",
    school: "oathbinding",
    tier: 1,
    stat: "wis",
    sensory: "A silver vow-thread snaps between you and your ally.",
    mechanical: "Absorb one blow meant for an adjacent ally.",
    tags: ["defense", "ally"],
  }),
  tierSpell({
    id: "sp_warmth_hearth",
    name: "Warmth of the Hearth",
    school: "oathbinding",
    tier: 2,
    stat: "wis",
    sensory: "Hearth-smoke warmth pools in your palms.",
    mechanical: "Heal 2d6 + spellcasting modifier HP.",
    tags: ["healing"],
  }),
  tierSpell({
    id: "sp_unbreakable_tether",
    name: "Unbreakable Tether",
    school: "oathbinding",
    tier: 3,
    stat: "wis",
    sensory: "Soul-light braids you to your partner; shared strength hums.",
    mechanical: "Shared buff with bonded partner: +2 to checks while linked.",
    tags: ["buff", "bond"],
  }),
]

export const DUET_SPELL_UNLOCK_STAGE: RomanceStage = "spark"

export const DUET_SPELLS: SpellDef[] = [
  {
    id: "duet_storm_glass_crossing",
    name: "Storm-Glass Crossing",
    school: "tidecraft",
    tier: 2,
    cost: { slotLevel: 0, duetNpcId: "ysra_venn", minStage: "spark" },
    dc: TIER_DC[2],
    stat: "wis",
    sensory: "Salt-light parts fog; Ysra steadies your wrist as the boat slips through.",
    mechanical: "Shield party from water/cold; +2 escape or Dex checks.",
    tags: ["duet", "travel", "defense"],
    duet: true,
  },
  {
    id: "duet_starlight_alignment",
    name: "Starlight Alignment",
    school: "starweaving",
    tier: 2,
    cost: { slotLevel: 0, duetNpcId: "orren_vale", minStage: "spark" },
    dc: TIER_DC[2],
    stat: "int",
    sensory: "Constellations snap into a map only you two can read.",
    mechanical: "Reveal hidden exits, weak points, illusions; +3 next Investigation or boss check.",
    tags: ["duet", "reveal"],
    duet: true,
  },
  {
    id: "duet_hearthlight_sanctuary",
    name: "Hearthlight Sanctuary",
    school: "oathbinding",
    tier: 2,
    cost: { slotLevel: 0, duetNpcId: "miri", minStage: "spark" },
    dc: TIER_DC[2],
    stat: "cha",
    sensory: "Quiet hearth-glow wraps the moment; fear loosens its grip.",
    mechanical: "Heal 2d8 + CHA; clear 1 fear/curse; grants recovery beat.",
    tags: ["duet", "healing"],
    duet: true,
  },
  {
    id: "duet_gilded_aegis",
    name: "Gilded Aegis",
    school: "veilcraft",
    tier: 2,
    cost: { slotLevel: 0, duetNpcId: "lord_cael_maren", minStage: "spark" },
    dc: TIER_DC[2],
    stat: "cha",
    sensory: "Manor silver blooms into a ward at your joined breath.",
    mechanical: "+3 AC for 2 turns; reflect 1d8 radiant on hit.",
    tags: ["duet", "defense"],
    duet: true,
  },
]

export const ALL_SPELLS: SpellDef[] = [...SPELL_CATALOG, ...DUET_SPELLS]

const spellById = new Map(ALL_SPELLS.map((s) => [s.id, s]))

export function getSpellById(id: string): SpellDef | undefined {
  return spellById.get(id)
}

export function spellsForSchool(school: MagicSchool): SpellDef[] {
  return SPELL_CATALOG.filter((s) => s.school === school)
}

export function catalogHasCoercion(): boolean {
  const banned = ["compulsion", "love_potion", "charm_person", "dominate"]
  return ALL_SPELLS.some((s) =>
    banned.some((b) => s.id.includes(b) || s.tags.includes(b)),
  )
}