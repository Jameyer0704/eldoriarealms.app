import { readFileSync } from "node:fs"
import { join } from "node:path"
import type { CharacterAppearance } from "@/lib/game/appearance"
import {
  ATTIRE_LABELS,
  BUILD_LABELS,
  HAIR_LENGTH_LABELS,
  HAIR_STYLE_LABELS,
  HEIGHT_LABELS,
  LINEAGE_LABELS,
  PRESENTATION_LABELS,
} from "@/lib/game/appearance"
import type { SceneTier } from "@/lib/scene/types"

export type ReferenceSheetOutfitSet = {
  tokens: string
  tiers: SceneTier[]
  when?: string
}

export type ReferenceSheet = {
  schemaVersion: number
  id: string
  slug: string
  name: string
  seed: number | null
  lockedTokens: string[]
  outfitSets: Record<string, ReferenceSheetOutfitSet>
  defaultOutfit: string
  doNotChange: string[]
  repoReferenceImages?: Partial<Record<"neutral" | "warm" | "guarded" | "hurt", string>>
}

const SHEET_DIR = join(process.cwd(), "content/eldoria/reference-sheets")

const BUILTIN_SLUGS = [
  "ysra-venn",
  "orren-vale",
  "miri",
  "cael-maren",
  "brenna-kestrel",
  "sable-marr",
] as const

export function referenceSheetPath(slug: string): string {
  return join(SHEET_DIR, `${slug}.json`)
}

export function loadReferenceSheet(slug: string): ReferenceSheet {
  const raw = JSON.parse(readFileSync(referenceSheetPath(slug), "utf8")) as ReferenceSheet
  return raw
}

export function loadBuiltinReferenceSheets(): Record<string, ReferenceSheet> {
  const out: Record<string, ReferenceSheet> = {}
  for (const slug of BUILTIN_SLUGS) {
    out[slug] = loadReferenceSheet(slug)
  }
  return out
}

export function refSheetSlugForNpcId(npcId: string, sheets: Record<string, ReferenceSheet>): string | null {
  const hit = Object.values(sheets).find((s) => s.id === npcId)
  return hit?.slug ?? null
}

export function pickOutfitSetForTier(
  sheet: ReferenceSheet,
  tier: SceneTier,
  preferredKey?: string,
): { key: string; set: ReferenceSheetOutfitSet } {
  const tryKey = (key: string) => {
    const set = sheet.outfitSets[key]
    if (set && set.tiers.includes(tier)) return { key, set }
    return null
  }
  if (preferredKey) {
    const picked = tryKey(preferredKey)
    if (picked) return picked
  }
  const def = tryKey(sheet.defaultOutfit)
  if (def) return def
  for (const [key, set] of Object.entries(sheet.outfitSets)) {
    if (set.tiers.includes(tier)) return { key, set }
  }
  const first = Object.entries(sheet.outfitSets)[0]
  return { key: first[0], set: first[1] }
}

export function buildPlayerReferenceSheet(appearance: CharacterAppearance): ReferenceSheet {
  const template = loadReferenceSheet("player-character.template")
  const lineage = LINEAGE_LABELS[appearance.lineage]
  const presentation = PRESENTATION_LABELS[appearance.presentation]
  const build = BUILD_LABELS[appearance.build]
  const height = HEIGHT_LABELS[appearance.height]
  const hairLength = HAIR_LENGTH_LABELS[appearance.hairLength]
  const hairStyle = HAIR_STYLE_LABELS[appearance.hairStyle]
  const attire = ATTIRE_LABELS[appearance.attire]
  const features =
    appearance.features.length > 0
      ? appearance.features.join(", ")
      : "no distinguishing fantasy features"
  const lockedTokens = [
    `adult ${presentation} player character, clearly 21+`,
    `${lineage} lineage with ${features}`,
    `${build} build, ${height} presence`,
    `${hairLength} ${hairStyle} hair`,
    `${attire} attire`,
  ]
  const outfitSets: Record<string, ReferenceSheetOutfitSet> = {
    default: {
      tokens: `${attire}, fully clothed fantasy adventure outfit`,
      tiers: ["pg13", "steamy"],
    },
  }
  return {
    ...template,
    id: "player",
    slug: "player",
    name: "Player heroine",
    seed: 880_001,
    lockedTokens,
    outfitSets,
    defaultOutfit: "default",
  }
}