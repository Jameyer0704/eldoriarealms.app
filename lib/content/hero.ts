import { sanitizeField } from "@/lib/ai/sanitize"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { lookupCanonicalItem } from "@/lib/game/content/items"
import type { CanonicalItem } from "@/lib/game/content/types"

export type VoiceId = "unhurried" | "bright" | "dry" | "warm" | "clipped" | "lilting"
export type TraitId = "watchful" | "loyal" | "restless" | "proud" | "gentle" | "sharp" | "private" | "daring"
export type FearId = "forgotten" | "beholden" | "abandoned" | "exposed" | "helpless" | "caged"
export type DesireId = "name" | "home" | "truth" | "pardon" | "belonging" | "freedom"
export type BackstoryId = "inn" | "court" | "grove" | "forge" | "march" | "archive" | "road" | "chapel"
export type KitId =
  | "lantern-watch"
  | "court-rapier"
  | "road-pack"
  | "quiet-tools"
  | "ink-and-light"
  | "vow-blade"
  | "river-rope"
  | "hearth-salve"
export type DynamicId = "slow-burn" | "rivals" | "friends" | "proximity" | "company"
export type PaceId = "slow-burn" | "dialogue" | "cozy"

export interface HeroSelection {
  voiceId: VoiceId
  traitIds: [TraitId, TraitId]
  fearId: FearId
  desireId: DesireId
  backstoryId: BackstoryId
  kitId: KitId
  dynamicId: DynamicId
  paceId: PaceId
}

type CatalogRow<T extends string> = { id: T; line: string; card: string }

export const VOICES: CatalogRow<VoiceId>[] = [
  { id: "unhurried", line: "Low and unhurried, as if the room can wait.", card: "low and unhurried" },
  { id: "bright", line: "Bright, and a half-step too quick.", card: "bright and quick" },
  { id: "dry", line: "Dry, precise, and never the first to laugh.", card: "dry and precise" },
  { id: "warm", line: "Warm, with a laugh they try to swallow.", card: "warm, laugh swallowed" },
  { id: "clipped", line: "Clipped and formal, softer at the end of a sentence.", card: "clipped, then soft" },
  { id: "lilting", line: "Lilting, like a story told at a table.", card: "lilting" },
]

export const TRAITS: CatalogRow<TraitId>[] = [
  { id: "watchful", line: "Notices who left the room.", card: "watchful" },
  { id: "loyal", line: "Keeps a promise past the point of comfort.", card: "loyal" },
  { id: "restless", line: "Stays kind and cannot stay still.", card: "restless" },
  { id: "proud", line: "Will not be talked down to.", card: "proud" },
  { id: "gentle", line: "Speaks to the frightened person first.", card: "gentle" },
  { id: "sharp", line: "Names the thing everyone else avoids.", card: "sharp" },
  { id: "private", line: "Gives a true answer only once.", card: "private" },
  { id: "daring", line: "Steps in before the plan is finished.", card: "daring" },
]

export const FEARS: CatalogRow<FearId>[] = [
  { id: "forgotten", line: "Being erased, the way the crown erases names.", card: "being forgotten" },
  { id: "beholden", line: "Owing a debt that coin cannot pay.", card: "a debt coin cannot pay" },
  { id: "abandoned", line: "Watching the company walk on without them.", card: "being left behind" },
  { id: "exposed", line: "A secret from home said aloud in a hall.", card: "a secret said in a hall" },
  { id: "helpless", line: "Standing still while someone they love is hurt.", card: "being unable to help" },
  { id: "caged", line: "A locked door and no window.", card: "a locked door" },
]

export const DESIRES: CatalogRow<DesireId>[] = [
  { id: "name", line: "A name the realm cannot take back.", card: "their name kept" },
  { id: "home", line: "A door that opens because it is theirs.", card: "a door of their own" },
  { id: "truth", line: "The true account of one erased night.", card: "one true account" },
  { id: "pardon", line: "To be believed about the thing they refused.", card: "to be believed" },
  { id: "belonging", line: "A place at the table that is not borrowed.", card: "a place at the table" },
  { id: "freedom", line: "A road that does not report to a crown.", card: "a road with no report" },
]

export const BACKSTORIES: CatalogRow<BackstoryId>[] = [
  { id: "inn", line: "Raised in a riverside inn that still owes the crown.", card: "Raised in a riverside inn" },
  { id: "court", line: "Left a masked court before their own name could be rewritten.", card: "Left a masked court" },
  { id: "grove", line: "Swore a vow in a silver grove and broke it to save a friend.", card: "Broke a grove vow to save a friend" },
  { id: "forge", line: "Worked a forge until the night the blade was stolen.", card: "Left a forge the night the blade vanished" },
  { id: "march", line: "Walked out of a burning village and did not look back.", card: "Walked out of a burning village" },
  { id: "archive", line: "Copied records that later claimed they had never been born.", card: "Copied records that erased them" },
  { id: "road", line: "Traveled with a company that scattered at the first snow.", card: "Lost a company at the first snow" },
  { id: "chapel", line: "Kept a chapel lamp lit for people the town would not house.", card: "Kept a chapel lamp for the unhoused" },
]

export const KITS: (CatalogRow<KitId> & { itemIds: [string, string] })[] = [
  {
    id: "lantern-watch",
    line: "A bullseye lantern and a healer's kit, for a road that stays dark.",
    card: "lantern and healer's kit",
    itemIds: ["lantern_bullseye", "healers_kit"],
  },
  {
    id: "court-rapier",
    line: "A rapier and a lute, for rooms where steel and a song both open doors.",
    card: "rapier and lute",
    itemIds: ["rapier", "lute"],
  },
  {
    id: "road-pack",
    line: "A bedroll and a day's rations, for someone who sleeps where the road ends.",
    card: "bedroll and rations",
    itemIds: ["bedroll", "rations"],
  },
  {
    id: "quiet-tools",
    line: "Thieves' tools and a dagger, for locks and for last resorts.",
    card: "thieves' tools and a dagger",
    itemIds: ["thieves_tools", "dagger"],
  },
  {
    id: "ink-and-light",
    line: "A component pouch and a torch, for work that needs light and a word.",
    card: "a component pouch and a torch",
    itemIds: ["component_pouch", "torch"],
  },
  {
    id: "vow-blade",
    line: "A longsword and a holy symbol, for a promise that has to be kept in public.",
    card: "a longsword and a holy symbol",
    itemIds: ["longsword", "holy_symbol"],
  },
  {
    id: "river-rope",
    line: "A coil of rope and a healing potion, for a river town.",
    card: "rope and a healing potion",
    itemIds: ["rope_hempen", "potion_of_healing"],
  },
  {
    id: "hearth-salve",
    line: "A healer's kit and antitoxin, for fevers and bad cups.",
    card: "a healer's kit and antitoxin",
    itemIds: ["healers_kit", "antitoxin"],
  },
]

export const DYNAMICS: CatalogRow<DynamicId>[] = [
  { id: "slow-burn", line: "Let trust take its time. A kiss has to be earned.", card: "Trust before a kiss." },
  { id: "rivals", line: "They begin on opposite sides of the room.", card: "They begin as rivals." },
  { id: "friends", line: "They start as allies. Care can surprise them.", card: "Friends before anything else." },
  { id: "proximity", line: "Keep them in the same place until the truth is said.", card: "Close quarters until the truth." },
  { id: "company", line: "The bond is the people who stay.", card: "The bond is the company." },
]

const HERO_PRESET_ORDER = ["enchantress", "scholar", "shadow", "knight", "wanderer", "devoted"] as const

export const HERO_PRESETS: Record<(typeof HERO_PRESET_ORDER)[number], HeroSelection> = {
  enchantress: {
    voiceId: "lilting",
    traitIds: ["proud", "gentle"],
    fearId: "exposed",
    desireId: "name",
    backstoryId: "court",
    kitId: "court-rapier",
    dynamicId: "slow-burn",
    paceId: "slow-burn",
  },
  scholar: {
    voiceId: "dry",
    traitIds: ["watchful", "private"],
    fearId: "forgotten",
    desireId: "truth",
    backstoryId: "archive",
    kitId: "ink-and-light",
    dynamicId: "friends",
    paceId: "dialogue",
  },
  shadow: {
    voiceId: "clipped",
    traitIds: ["sharp", "private"],
    fearId: "caged",
    desireId: "freedom",
    backstoryId: "inn",
    kitId: "quiet-tools",
    dynamicId: "rivals",
    paceId: "slow-burn",
  },
  knight: {
    voiceId: "warm",
    traitIds: ["loyal", "daring"],
    fearId: "helpless",
    desireId: "pardon",
    backstoryId: "chapel",
    kitId: "vow-blade",
    dynamicId: "slow-burn",
    paceId: "slow-burn",
  },
  wanderer: {
    voiceId: "unhurried",
    traitIds: ["restless", "watchful"],
    fearId: "abandoned",
    desireId: "freedom",
    backstoryId: "road",
    kitId: "road-pack",
    dynamicId: "company",
    paceId: "cozy",
  },
  devoted: {
    voiceId: "warm",
    traitIds: ["gentle", "loyal"],
    fearId: "beholden",
    desireId: "home",
    backstoryId: "chapel",
    kitId: "hearth-salve",
    dynamicId: "friends",
    paceId: "cozy",
  },
}

const QUICK_BUILD_MAP: Record<string, (typeof HERO_PRESET_ORDER)[number]> = {
  "lantern-knight": "knight",
  "star-archivist": "scholar",
  "tide-sorceress": "enchantress",
  "briar-ranger": "wanderer",
  "hearth-cleric": "devoted",
  "quiet-knife": "shadow",
}

function clamp01(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  if (n >= 1) return 0.999999
  return n
}

function isMember<T extends string>(ids: readonly T[], value: unknown): value is T {
  return typeof value === "string" && ids.includes(value as T)
}

const VOICE_IDS = VOICES.map((v) => v.id)
const TRAIT_IDS = TRAITS.map((t) => t.id)
const FEAR_IDS = FEARS.map((f) => f.id)
const DESIRE_IDS = DESIRES.map((d) => d.id)
const BACKSTORY_IDS = BACKSTORIES.map((b) => b.id)
const KIT_IDS = KITS.map((k) => k.id)
const DYNAMIC_IDS = DYNAMICS.map((d) => d.id)
const PACE_IDS: PaceId[] = ["slow-burn", "dialogue", "cozy"]

export function voiceById(id: VoiceId) {
  return VOICES.find((v) => v.id === id)!
}
export function traitById(id: TraitId) {
  return TRAITS.find((t) => t.id === id)!
}
export function fearById(id: FearId) {
  return FEARS.find((f) => f.id === id)!
}
export function desireById(id: DesireId) {
  return DESIRES.find((d) => d.id === id)!
}
export function backstoryById(id: BackstoryId) {
  return BACKSTORIES.find((b) => b.id === id)!
}
export function kitById(id: KitId) {
  return KITS.find((k) => k.id === id)!
}
export function dynamicById(id: DynamicId) {
  return DYNAMICS.find((d) => d.id === id)!
}

export function paceNoteForId(id: PaceId): string {
  switch (id) {
    case "dialogue":
      return "More dialogue"
    case "cozy":
      return "Cozy & descriptive"
    case "slow-burn":
    default:
      return "Slow-burn tension"
  }
}

export function presetIdForArchetype(id: string): (typeof HERO_PRESET_ORDER)[number] {
  if (QUICK_BUILD_MAP[id]) return QUICK_BUILD_MAP[id]
  if (HERO_PRESET_ORDER.includes(id as (typeof HERO_PRESET_ORDER)[number])) {
    return id as (typeof HERO_PRESET_ORDER)[number]
  }
  return "enchantress"
}

export function selectionForPreset(id: string): HeroSelection {
  const presetId = presetIdForArchetype(id)
  return { ...HERO_PRESETS[presetId] }
}

export function parseHeroSelection(raw: unknown): HeroSelection | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const o = raw as Record<string, unknown>
  if (!isMember(VOICE_IDS, o.voiceId)) return undefined
  if (!isMember(FEAR_IDS, o.fearId)) return undefined
  if (!isMember(DESIRE_IDS, o.desireId)) return undefined
  if (!isMember(BACKSTORY_IDS, o.backstoryId)) return undefined
  if (!isMember(KIT_IDS, o.kitId)) return undefined
  if (!isMember(DYNAMIC_IDS, o.dynamicId)) return undefined
  if (!isMember(PACE_IDS, o.paceId)) return undefined
  if (!Array.isArray(o.traitIds) || o.traitIds.length !== 2) return undefined
  const t0 = o.traitIds[0]
  const t1 = o.traitIds[1]
  if (!isMember(TRAIT_IDS, t0) || !isMember(TRAIT_IDS, t1) || t0 === t1) return undefined
  return {
    voiceId: o.voiceId,
    traitIds: [t0, t1],
    fearId: o.fearId,
    desireId: o.desireId,
    backstoryId: o.backstoryId,
    kitId: o.kitId,
    dynamicId: o.dynamicId,
    paceId: o.paceId,
  }
}

export function heroNameDecision(raw: unknown): { name?: string; blocked: boolean } {
  const cleaned = sanitizeField(typeof raw === "string" ? raw : raw == null ? undefined : String(raw), 60)
  if (!cleaned) return { blocked: true }
  if (fictionLimitViolation(cleaned)) return { blocked: true }
  return { name: cleaned, blocked: false }
}

export function kitItems(kitId: KitId): CanonicalItem[] {
  const kit = kitById(kitId)
  const items: CanonicalItem[] = []
  for (const itemId of kit.itemIds) {
    const item = lookupCanonicalItem(itemId)
    if (!item) throw new Error(`kit ${kitId} missing item ${itemId}`)
    items.push(item)
  }
  return items
}

export function randomHeroSelection(random: () => number = Math.random): {
  presetId: string
  selection: HeroSelection
} {
  const index = Math.min(5, Math.floor(clamp01(random()) * 6))
  const presetId = HERO_PRESET_ORDER[index]!
  return { presetId, selection: selectionForPreset(presetId) }
}