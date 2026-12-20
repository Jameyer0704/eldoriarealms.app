import type { CharacterRace } from "@/lib/types"
import type {
  BuildId,
  EyeShapeId,
  LineageId,
  PresentationId,
} from "@/lib/game/appearance"
import { CHARACTER_RACES } from "@/lib/types"
import {
  ACCESSORY_OPTIONS,
  HAIR_LAYER_OPTIONS,
  OUTFIT_LAYER_OPTIONS,
} from "@/lib/game/cartoon-creator"
import {
  BUILDS as BUILD_IDS,
  EYE_SHAPES as EYE_SHAPE_IDS,
  LINEAGES as LINEAGE_IDS,
  PRESENTATIONS as PRESENTATION_IDS,
} from "@/lib/game/appearance"
import type { CreatorArchetypePresetId } from "@/lib/character-creator/preview-manifest"

export const CREATOR_V1_BASE = "/creator/v1" as const

export const CREATOR_V1_PRESET_IDS = [
  "enchantress",
  "scholar",
  "shadow",
  "knight",
  "devoted",
  "wanderer",
] as const satisfies readonly CreatorArchetypePresetId[]

const ARCHETYPE_TO_PRESET_THUMB: Record<string, CreatorArchetypePresetId> = {
  enchantress: "enchantress",
  "tide-sorceress": "enchantress",
  scholar: "scholar",
  "star-archivist": "scholar",
  shadow: "shadow",
  "quiet-knife": "shadow",
  knight: "knight",
  "lantern-knight": "knight",
  devoted: "devoted",
  "hearth-cleric": "devoted",
  wanderer: "wanderer",
  "briar-ranger": "wanderer",
}

export function characterRaceToAncestrySlug(race: CharacterRace): string {
  return race.toLowerCase().replace(/\s+/g, "-")
}

export function creatorV1AncestryCardSrc(race: CharacterRace): string {
  return `${CREATOR_V1_BASE}/ancestry/ancestry-${characterRaceToAncestrySlug(race)}.webp`
}

export function archetypeIdToPresetThumbId(archetypeId: string): CreatorArchetypePresetId | null {
  if ((CREATOR_V1_PRESET_IDS as readonly string[]).includes(archetypeId)) {
    return archetypeId as CreatorArchetypePresetId
  }
  return ARCHETYPE_TO_PRESET_THUMB[archetypeId] ?? null
}

export function creatorV1PresetThumbSrc(presetId: CreatorArchetypePresetId): string {
  return `${CREATOR_V1_BASE}/presets/preset-${presetId}.webp`
}

export function creatorV1PortraitPlaceholderSrc(): string {
  return `${CREATOR_V1_BASE}/portrait-placeholder-frame.png`
}

export function creatorV1LineageIconSrc(lineage: LineageId): string {
  return `${CREATOR_V1_BASE}/icons/icon-lineage-${lineage}.png`
}

export function creatorV1PresentationIconSrc(presentation: PresentationId): string {
  return `${CREATOR_V1_BASE}/icons/icon-presentation-${presentation}.png`
}

export function creatorV1BuildIconSrc(build: BuildId): string {
  return `${CREATOR_V1_BASE}/icons/icon-build-${build}.png`
}

export function creatorV1EyeShapeIconSrc(eyeShape: EyeShapeId): string {
  return `${CREATOR_V1_BASE}/icons/icon-eye-shape-${eyeShape}.png`
}

export function hairLayerIdToIconSlug(layerId: string): string {
  const match = layerId.match(/^hair-(.+?)(?:-long)?-front$/)
  return match?.[1] ?? layerId.replace(/^hair-/, "")
}

export function creatorV1HairIconSrcFromLayerId(layerId: string): string {
  return `${CREATOR_V1_BASE}/icons/icon-hair-${hairLayerIdToIconSlug(layerId)}.png`
}

export function outfitLayerIdToIconSlug(layerId: string): string {
  return layerId.replace(/^outfit-/, "")
}

export function creatorV1OutfitIconSrcFromLayerId(layerId: string): string {
  return `${CREATOR_V1_BASE}/icons/icon-outfit-${outfitLayerIdToIconSlug(layerId)}.png`
}

export function accessoryLayerIdToIconSlug(layerId: string | null): string {
  if (!layerId) return "none"
  return layerId.replace(/^acc-/, "")
}

export function creatorV1AccessoryIconSrc(accessoryLayerId: string | null): string {
  return `${CREATOR_V1_BASE}/icons/icon-accessory-${accessoryLayerIdToIconSlug(accessoryLayerId)}.png`
}

/** Relative paths under public/ for filesystem tests. */
export function creatorV1PublicPaths(): {
  ancestry: { race: CharacterRace; relative: string }[]
  presets: { id: CreatorArchetypePresetId; relative: string }[]
  icons: { label: string; relative: string }[]
  portraitPlaceholder: string
} {
  const ancestry = CHARACTER_RACES.map((race) => ({
    race,
    relative: `public/creator/v1/ancestry/ancestry-${characterRaceToAncestrySlug(race)}.webp`,
  }))
  const presets = CREATOR_V1_PRESET_IDS.map((id) => ({
    id,
    relative: `public/creator/v1/presets/preset-${id}.webp`,
  }))
  const icons: { label: string; relative: string }[] = []
  for (const id of LINEAGE_IDS) {
    icons.push({ label: `lineage:${id}`, relative: `public/creator/v1/icons/icon-lineage-${id}.png` })
  }
  for (const id of PRESENTATION_IDS) {
    icons.push({
      label: `presentation:${id}`,
      relative: `public/creator/v1/icons/icon-presentation-${id}.png`,
    })
  }
  for (const id of BUILD_IDS) {
    icons.push({ label: `build:${id}`, relative: `public/creator/v1/icons/icon-build-${id}.png` })
  }
  for (const id of EYE_SHAPE_IDS) {
    icons.push({
      label: `eye-shape:${id}`,
      relative: `public/creator/v1/icons/icon-eye-shape-${id}.png`,
    })
  }
  for (const row of HAIR_LAYER_OPTIONS) {
    icons.push({
      label: `hair:${row.layerId}`,
      relative: `public/creator/v1/icons/icon-hair-${hairLayerIdToIconSlug(row.layerId)}.png`,
    })
  }
  for (const row of OUTFIT_LAYER_OPTIONS) {
    icons.push({
      label: `outfit:${row.layerId}`,
      relative: `public/creator/v1/icons/icon-outfit-${outfitLayerIdToIconSlug(row.layerId)}.png`,
    })
  }
  icons.push({
    label: "accessory:none",
    relative: "public/creator/v1/icons/icon-accessory-none.png",
  })
  for (const row of ACCESSORY_OPTIONS) {
    icons.push({
      label: `accessory:${row.layerId}`,
      relative: `public/creator/v1/icons/icon-accessory-${accessoryLayerIdToIconSlug(row.layerId)}.png`,
    })
  }
  return {
    ancestry,
    presets,
    icons,
    portraitPlaceholder: "public/creator/v1/portrait-placeholder-frame.png",
  }
}
