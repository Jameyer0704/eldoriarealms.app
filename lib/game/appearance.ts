import type { CharacterRace } from "@/lib/types"
import type { CharacterMeta, LoveInterestPreference } from "@/lib/game/character-meta"
import { sanitizeField } from "@/lib/ai/sanitize"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { ELDORIA_NPC_CAST, npcDefinitionById } from "@/lib/world/npc-cast"

export type LineageId =
  | "human"
  | "high-elf"
  | "fae"
  | "half-vampire"
  | "tiefling"
  | "shadowborn"
  | "celestial"

export type PresentationId = "feminine" | "masculine" | "androgynous"
export type BuildId = "willowy" | "soft" | "athletic" | "statuesque" | "compact"
export type HeightPresence = "petite" | "average" | "tall" | "commanding"
export type EyeShapeId = "almond" | "round" | "upturned" | "glowing"
export type HairLengthId = "cropped" | "shoulder" | "long" | "waist"
export type HairStyleId = "loose-waves" | "long-straight" | "braided-crown" | "slicked" | "wild-curls" | "half-up"
export type DistinguishingFeatureId =
  | "pointed-ears"
  | "horns"
  | "fae-wings"
  | "freckles"
  | "battle-scars"
  | "arcane-tattoos"
  | "moonlit-markings"
export type AttireId =
  | "court-gown"
  | "shadow-leather"
  | "starlight-robes"
  | "silver-armor"
  | "velvet-corset"
  | "travel-cloak"
export type RomanceVibeId = "sharp-tongued" | "guarded" | "tender" | "ruthless" | "playful"
export type CompanionArchetypeId =
  | "court-rival"
  | "gentle-knight"
  | "wild-ranger"
  | "veiled-spy"
  | "starlit-mage"
  | "warm-smith"

export interface CustomCompanion {
  source: "canon" | "custom"
  canonId?: string
  name?: string
  archetype?: CompanionArchetypeId
  vibe?: RomanceVibeId
  look?: string
}

export interface CharacterAppearance {
  lineage: LineageId
  presentation: PresentationId
  build: BuildId
  height: HeightPresence
  eyeShape: EyeShapeId
  hairLength: HairLengthId
  hairStyle: HairStyleId
  features: DistinguishingFeatureId[]
  attire: AttireId
  vibe: RomanceVibeId
  companion?: CustomCompanion
}

export const LINEAGES: LineageId[] = [
  "human",
  "high-elf",
  "fae",
  "half-vampire",
  "tiefling",
  "shadowborn",
  "celestial",
]
export const PRESENTATIONS: PresentationId[] = ["feminine", "masculine", "androgynous"]
export const BUILDS: BuildId[] = ["willowy", "soft", "athletic", "statuesque", "compact"]
export const HEIGHTS: HeightPresence[] = ["petite", "average", "tall", "commanding"]
export const EYE_SHAPES: EyeShapeId[] = ["almond", "round", "upturned", "glowing"]
export const HAIR_LENGTHS: HairLengthId[] = ["cropped", "shoulder", "long", "waist"]
export const HAIR_STYLES: HairStyleId[] = ["loose-waves", "long-straight", "braided-crown", "slicked", "wild-curls", "half-up"]
export const FEATURES: DistinguishingFeatureId[] = [
  "pointed-ears",
  "horns",
  "fae-wings",
  "freckles",
  "battle-scars",
  "arcane-tattoos",
  "moonlit-markings",
]
export const ATTIRES: AttireId[] = [
  "court-gown",
  "shadow-leather",
  "starlight-robes",
  "silver-armor",
  "velvet-corset",
  "travel-cloak",
]
export const VIBES: RomanceVibeId[] = ["sharp-tongued", "guarded", "tender", "ruthless", "playful"]
export const COMPANION_ARCHETYPES: CompanionArchetypeId[] = [
  "court-rival",
  "gentle-knight",
  "wild-ranger",
  "veiled-spy",
  "starlit-mage",
  "warm-smith",
]

const ROMANCEABLE_CANON = new Set(
  ELDORIA_NPC_CAST.filter((n) => n.romanceable).map((n) => n.id),
)

export const LINEAGE_RACE: Record<LineageId, CharacterRace> = {
  human: "Human",
  "high-elf": "Elf",
  fae: "Elf",
  "half-vampire": "Half-Elf",
  tiefling: "Tiefling",
  shadowborn: "Human",
  celestial: "Aasimar",
}

export const PRESENTATION_LABELS: Record<PresentationId, string> = {
  feminine: "Feminine",
  masculine: "Masculine",
  androgynous: "Androgynous",
}
export const BUILD_LABELS: Record<BuildId, string> = {
  willowy: "Willowy",
  soft: "Soft",
  athletic: "Athletic",
  statuesque: "Statuesque",
  compact: "Compact",
}
export const HEIGHT_LABELS: Record<HeightPresence, string> = {
  petite: "Petite",
  average: "Average",
  tall: "Tall",
  commanding: "Commanding",
}
export const EYE_SHAPE_LABELS: Record<EyeShapeId, string> = {
  almond: "Almond",
  round: "Round",
  upturned: "Upturned",
  glowing: "Glowing",
}
export const HAIR_LENGTH_LABELS: Record<HairLengthId, string> = {
  cropped: "Cropped",
  shoulder: "Shoulder",
  long: "Long",
  waist: "Waist-length",
}
export const HAIR_STYLE_LABELS: Record<HairStyleId, string> = {
  "loose-waves": "Loose waves",
  "long-straight": "Long straight",
  "braided-crown": "Braided crown",
  slicked: "Slicked",
  "wild-curls": "Wild curls",
  "half-up": "Half up",
}

export const LINEAGE_LABELS: Record<LineageId, string> = {
  human: "Human",
  "high-elf": "High Elf",
  fae: "Fae",
  "half-vampire": "Half-Vampire",
  tiefling: "Tiefling",
  shadowborn: "Shadowborn",
  celestial: "Celestial",
}

export const ATTIRE_LABELS: Record<AttireId, string> = {
  "court-gown": "Royal court gown",
  "shadow-leather": "Shadow rogue leather",
  "starlight-robes": "Starlight arcane robes",
  "silver-armor": "Silver knight armor",
  "velvet-corset": "Velvet corset & cloak",
  "travel-cloak": "Traveler's cloak",
}

export const VIBE_LABELS: Record<RomanceVibeId, string> = {
  "sharp-tongued": "Sharp-Tongued",
  guarded: "Guarded",
  tender: "Tender",
  ruthless: "Ruthless",
  playful: "Playful",
}

export const FEATURE_LABELS: Record<DistinguishingFeatureId, string> = {
  "pointed-ears": "Pointed Ears",
  horns: "Horns",
  "fae-wings": "Fae Wings",
  freckles: "Freckles",
  "battle-scars": "Battle Scars",
  "arcane-tattoos": "Arcane Tattoos",
  "moonlit-markings": "Moonlit Markings",
}

export const COMPANION_ARCHETYPE_LABELS: Record<CompanionArchetypeId, string> = {
  "court-rival": "Court rival",
  "gentle-knight": "Gentle knight",
  "wild-ranger": "Wild ranger",
  "veiled-spy": "Veiled spy",
  "starlit-mage": "Starlit mage",
  "warm-smith": "Warm smith",
}

export const COMPANION_ARCHETYPE_VOICES: Record<CompanionArchetypeId, string> = {
  "court-rival": "polished, amused, never first to yield",
  "gentle-knight": "quiet, formal, warm under the armor",
  "wild-ranger": "spare, outdoor, a joke at the wrong moment",
  "veiled-spy": "soft, exact, answers with a question",
  "starlit-mage": "dreamy, precise about names",
  "warm-smith": "rough warmth, teasing, hands always busy",
}

export const SKIN_SWATCHES = [
  { id: "Porcelain", label: "Porcelain", hex: "#f3e0d0" },
  { id: "Warm beige", label: "Warm beige", hex: "#d4a574" },
  { id: "Golden", label: "Golden", hex: "#c68642" },
  { id: "Deep bronze", label: "Deep bronze", hex: "#8d5524" },
  { id: "Rich mahogany", label: "Rich mahogany", hex: "#3d2314" },
] as const

export const PALETTE_SWATCHES = [
  { id: "Rose gold", label: "Rose gold", hex: "#e8b4b8" },
  { id: "Midnight jewel", label: "Midnight jewel", hex: "#4a3f6b" },
  { id: "Forest sage", label: "Forest sage", hex: "#5c7a62" },
  { id: "Sunset ember", label: "Sunset ember", hex: "#c45c3e" },
  { id: "Moonlit silver", label: "Moonlit silver", hex: "#a8b4c4" },
] as const

export const HAIR_SWATCHES = [
  { id: "Raven black", label: "Raven black", hex: "#1c1a22" },
  { id: "Golden", label: "Golden", hex: "#e0b15a" },
  { id: "Auburn", label: "Auburn", hex: "#8a3e2a" },
  { id: "Silver", label: "Silver", hex: "#d5d8e0" },
  { id: "Chestnut", label: "Chestnut", hex: "#6b3a2a" },
  { id: "Copper", label: "Copper", hex: "#c46b3a" },
  { id: "White-gold", label: "White-gold", hex: "#f4efe4" },
] as const

export const EYE_SWATCHES = [
  { id: "Green", label: "Green", hex: "#3d7a4a" },
  { id: "Amber", label: "Amber", hex: "#c47a2a" },
  { id: "Violet", label: "Violet", hex: "#6b4f8a" },
  { id: "Storm grey", label: "Storm grey", hex: "#6a7a88" },
  { id: "Warm brown", label: "Warm brown", hex: "#6b4423" },
] as const

export function lineageToCharacterRace(id: LineageId): CharacterRace {
  return LINEAGE_RACE[id]
}

/** Closest shipped appearance lineage for a saved character race. */
export function lineageForCharacterRace(race: CharacterRace): LineageId {
  switch (race) {
    case "Elf":
      return "high-elf"
    case "Half-Elf":
      return "half-vampire"
    case "Tiefling":
      return "tiefling"
    case "Aasimar":
      return "celestial"
    case "Human":
    case "Dwarf":
    case "Halfling":
    case "Dragonborn":
    case "Half-Orc":
    case "Gnome":
    case "Goliath":
    case "Tabaxi":
    default:
      return "human"
  }
}

function parseCompanion(raw: unknown): CustomCompanion | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const o = raw as CustomCompanion
  if (o.source !== "canon" && o.source !== "custom") return undefined
  if (o.source === "canon") {
    if (!o.canonId || !ROMANCEABLE_CANON.has(o.canonId)) return undefined
    const out: CustomCompanion = { source: "canon", canonId: o.canonId }
    if (o.vibe && VIBES.includes(o.vibe)) out.vibe = o.vibe
    return out
  }
  const name = sanitizeField(o.name, 40)
  if (!name) return undefined
  const out: CustomCompanion = { source: "custom", name }
  if (o.archetype && COMPANION_ARCHETYPES.includes(o.archetype)) out.archetype = o.archetype
  if (o.vibe && VIBES.includes(o.vibe)) out.vibe = o.vibe
  if (o.look) {
    const look = sanitizeField(o.look, 80)
    if (look && !fictionLimitViolation(look)) out.look = look
  }
  return out
}

/** Old saves without appearance still render with the proof cartoon layers. */
export function defaultAppearanceForLegacyMeta(archetypeId?: string): CharacterAppearance {
  return presetAppearance(archetypeId ?? "enchantress")
}

export function parseAppearance(raw: unknown): CharacterAppearance | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const o = raw as Record<string, unknown>
  if (!LINEAGES.includes(o.lineage as LineageId)) return undefined
  if (!PRESENTATIONS.includes(o.presentation as PresentationId)) return undefined
  if (!BUILDS.includes(o.build as BuildId)) return undefined
  if (!HEIGHTS.includes(o.height as HeightPresence)) return undefined
  if (!EYE_SHAPES.includes(o.eyeShape as EyeShapeId)) return undefined
  if (!HAIR_LENGTHS.includes(o.hairLength as HairLengthId)) return undefined
  if (!HAIR_STYLES.includes(o.hairStyle as HairStyleId)) return undefined
  if (!ATTIRES.includes(o.attire as AttireId)) return undefined
  if (!VIBES.includes(o.vibe as RomanceVibeId)) return undefined

  const featRaw = Array.isArray(o.features) ? o.features : []
  const features: DistinguishingFeatureId[] = []
  for (const f of featRaw) {
    if (typeof f === "string" && FEATURES.includes(f as DistinguishingFeatureId)) {
      if (!features.includes(f as DistinguishingFeatureId)) features.push(f as DistinguishingFeatureId)
    }
    if (features.length >= 3) break
  }

  const companion = parseCompanion(o.companion)

  const appearance: CharacterAppearance = {
    lineage: o.lineage as LineageId,
    presentation: o.presentation as PresentationId,
    build: o.build as BuildId,
    height: o.height as HeightPresence,
    eyeShape: o.eyeShape as EyeShapeId,
    hairLength: o.hairLength as HairLengthId,
    hairStyle: o.hairStyle as HairStyleId,
    features,
    attire: o.attire as AttireId,
    vibe: o.vibe as RomanceVibeId,
  }
  if (companion) appearance.companion = companion
  return appearance
}

export function legacyStyleForAttire(attire: AttireId): string {
  switch (attire) {
    case "court-gown":
      return "Court gown"
    case "shadow-leather":
      return "Leather and lace"
    case "starlight-robes":
      return "Starlight arcane robes"
    case "silver-armor":
      return "Battle regalia"
    case "velvet-corset":
      return "Velvet corset & cloak"
    case "travel-cloak":
      return "Traveler's cloak"
    default:
      return "Court gown"
  }
}

const PRESET_CHARACTER_RACE: Record<string, CharacterRace> = {
  enchantress: "Half-Elf",
  scholar: "Elf",
  shadow: "Halfling",
  knight: "Human",
  devoted: "Dwarf",
  wanderer: "Half-Elf",
}

function featuresForLineage(
  lineage: LineageId,
  features: DistinguishingFeatureId[],
): DistinguishingFeatureId[] {
  return features.filter((feature) => {
    if (feature === "fae-wings") return lineage === "fae"
    if (feature === "horns") return lineage === "tiefling"
    if (feature === "pointed-ears") {
      return lineage === "high-elf" || lineage === "fae" || lineage === "half-vampire"
    }
    return true
  })
}

function presetLook(archetypeId: string): CharacterAppearance {
  const base = (partial: Omit<CharacterAppearance, "companion">): CharacterAppearance => ({ ...partial })
  switch (archetypeId) {
    case "scholar":
      return base({
        lineage: "high-elf",
        presentation: "feminine",
        build: "willowy",
        height: "average",
        eyeShape: "almond",
        hairLength: "long",
        hairStyle: "braided-crown",
        features: ["pointed-ears", "moonlit-markings"],
        attire: "starlight-robes",
        vibe: "guarded",
      })
    case "shadow":
      return base({
        lineage: "half-vampire",
        presentation: "feminine",
        build: "athletic",
        height: "average",
        eyeShape: "upturned",
        hairLength: "shoulder",
        hairStyle: "slicked",
        features: ["moonlit-markings"],
        attire: "shadow-leather",
        vibe: "sharp-tongued",
      })
    case "knight":
      return base({
        lineage: "human",
        presentation: "masculine",
        build: "athletic",
        height: "commanding",
        eyeShape: "round",
        hairLength: "cropped",
        hairStyle: "slicked",
        features: ["battle-scars"],
        attire: "silver-armor",
        vibe: "tender",
      })
    case "wanderer":
      return base({
        lineage: "fae",
        presentation: "feminine",
        build: "willowy",
        height: "tall",
        eyeShape: "glowing",
        hairLength: "long",
        hairStyle: "loose-waves",
        features: ["pointed-ears", "fae-wings"],
        attire: "travel-cloak",
        vibe: "playful",
      })
    case "devoted":
      return base({
        lineage: "celestial",
        presentation: "masculine",
        build: "soft",
        height: "average",
        eyeShape: "round",
        hairLength: "shoulder",
        hairStyle: "half-up",
        features: ["moonlit-markings"],
        attire: "velvet-corset",
        vibe: "tender",
      })
    case "enchantress":
    default:
      return base({
        lineage: "high-elf",
        presentation: "feminine",
        build: "statuesque",
        height: "tall",
        eyeShape: "almond",
        hairLength: "long",
        hairStyle: "loose-waves",
        features: ["pointed-ears"],
        attire: "court-gown",
        vibe: "playful",
      })
  }
}

export function presetAppearance(archetypeId: string): CharacterAppearance {
  const look = presetLook(archetypeId)
  const race = PRESET_CHARACTER_RACE[archetypeId] ?? "Half-Elf"
  const lineage = lineageForCharacterRace(race)
  return {
    ...look,
    lineage,
    features: featuresForLineage(lineage, look.features),
  }
}

export function presetLegacyLook(archetypeId: string): {
  hair: string
  eyes: string
  skinTone: string
  palette: string
  style: string
} {
  const app = presetAppearance(archetypeId)
  switch (archetypeId) {
    case "scholar":
      return {
        hair: "Silver",
        eyes: "Violet",
        skinTone: "Porcelain",
        palette: "Moonlit silver",
        style: legacyStyleForAttire(app.attire),
      }
    case "shadow":
      return {
        hair: "Raven black",
        eyes: "Storm grey",
        skinTone: "Porcelain",
        palette: "Midnight jewel",
        style: legacyStyleForAttire(app.attire),
      }
    case "knight":
      return {
        hair: "Chestnut",
        eyes: "Warm brown",
        skinTone: "Warm beige",
        palette: "Rose gold",
        style: legacyStyleForAttire(app.attire),
      }
    case "wanderer":
      return {
        hair: "Golden",
        eyes: "Amber",
        skinTone: "Golden",
        palette: "Forest sage",
        style: legacyStyleForAttire(app.attire),
      }
    case "devoted":
      return {
        hair: "Auburn",
        eyes: "Amber",
        skinTone: "Warm beige",
        palette: "Sunset ember",
        style: legacyStyleForAttire(app.attire),
      }
  }
  return {
    hair: "Auburn",
    eyes: "Green",
    skinTone: "Warm beige",
    palette: "Rose gold",
    style: legacyStyleForAttire(app.attire),
  }
}

function legacyAppearanceLine(meta: CharacterMeta): string {
  const gender =
    meta.gender === "man" ? "man" : meta.gender === "nonbinary" ? "nonbinary person" : "woman"
  const skin = meta.skinTone ? `${meta.skinTone} skin, ` : ""
  const palette = meta.palette ? `${meta.palette} palette, ` : ""
  return `${gender}, ${skin}${meta.hair} hair, ${meta.eyes} eyes, ${palette}${meta.style.toLowerCase()} outfit vibe`
}

export function formatAppearanceSummary(meta: CharacterMeta): string {
  if (!meta.appearance) return legacyAppearanceLine(meta).slice(0, 320)
  const a = meta.appearance
  const lineage = LINEAGE_LABELS[a.lineage]
  const vibe = VIBE_LABELS[a.vibe]
  const attire = ATTIRE_LABELS[a.attire].toLowerCase()
  const featureText =
    a.features.length > 0 ? a.features.map((f) => FEATURE_LABELS[f]).join(", ") : ""
  const hairPart = `${meta.hair.toLowerCase()} ${a.hairStyle.replace(/-/g, " ")} hair`
  const eyesPart = `${meta.eyes.toLowerCase()} eyes`
  let sentence = `A ${a.height} ${lineage} ${meta.gender === "man" ? "man" : meta.gender === "nonbinary" ? "person" : "woman"} with ${hairPart}, ${eyesPart}, ${featureText ? `${featureText}, ` : ""}dressed in ${attire}, ${vibe} aura.`
  if (sentence.length > 320) sentence = sentence.slice(0, 317) + "…"
  return sentence
}

export function memorySeedFromMeta(
  meta: CharacterMeta | null,
  fallback: { pronouns: string; loveInterest: LoveInterestPreference },
): {
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
} {
  if (!meta) return fallback
  return {
    pronouns: meta.pronouns || fallback.pronouns,
    loveInterest: meta.loveInterest ?? fallback.loveInterest,
    lookVibe: formatAppearanceSummary(meta).slice(0, 320),
    companion: meta.appearance?.companion,
  }
}

function clamp01(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  if (n >= 1) return 0.999999
  return n
}

function pickRandom<T>(rows: readonly T[], random: () => number): T {
  const index = Math.min(rows.length - 1, Math.floor(clamp01(random()) * rows.length))
  return rows[index]!
}

export function randomAppearance(random: () => number = Math.random): CharacterAppearance {
  const lineage = pickRandom(LINEAGES, random)
  const featurePool = FEATURES.filter((feature) => {
    if (feature === "fae-wings") return lineage === "fae"
    if (feature === "horns") return lineage === "tiefling"
    if (feature === "pointed-ears") return lineage === "high-elf" || lineage === "fae" || lineage === "half-vampire"
    return true
  })
  const first = pickRandom(featurePool, random)
  const rest = featurePool.filter((feature) => feature !== first)
  const features = rest.length > 0 && random() >= 0.5 ? [first, pickRandom(rest, random)] : [first]
  return {
    lineage,
    presentation: pickRandom(PRESENTATIONS, random),
    build: pickRandom(BUILDS, random),
    height: pickRandom(HEIGHTS, random),
    eyeShape: pickRandom(EYE_SHAPES, random),
    hairLength: pickRandom(HAIR_LENGTHS, random),
    hairStyle: pickRandom(HAIR_STYLES, random),
    features,
    attire: pickRandom(ATTIRES, random),
    vibe: pickRandom(VIBES, random),
  }
}

export function companionCueFromMeta(meta: CharacterMeta | null): string {
  const c = meta?.appearance?.companion
  if (!c) return ""
  if (c.source === "canon" && c.canonId) {
    const def = npcDefinitionById(c.canonId)
    if (!def) return ""
    const vibe = c.vibe ? VIBE_LABELS[c.vibe] : "open"
    const line = `${def.name}, ${def.role}, vibe ${vibe}`
    return line.slice(0, 180)
  }
  if (c.source === "custom" && c.name) {
    const arch = c.archetype ? COMPANION_ARCHETYPE_LABELS[c.archetype] : "Companion"
    const vibe = c.vibe ? VIBE_LABELS[c.vibe] : "open"
    const line = `${c.name}, ${arch}, vibe ${vibe}`
    return line.slice(0, 180)
  }
  return ""
}