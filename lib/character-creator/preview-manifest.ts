/**
 * Single manifest for character-creator live preview art.
 * Lyra: extend `layers` and `archetypeDefaults` — paths must exist under public/assets.
 */
import type { CharacterAppearance } from "@/lib/game/appearance"
import {
  SHIPPED_CREATOR_ASSETS,
  layersForMeta,
  resolveCreatorLayers,
  type CartoonCreatorColors,
  type CartoonCreatorLayers,
} from "@/lib/game/cartoon-creator"

export type CreatorArchetypePresetId =
  | "enchantress"
  | "scholar"
  | "shadow"
  | "knight"
  | "wanderer"
  | "devoted"

export interface CreatorPreviewManifest {
  /** Shipped layer basenames (without category path). */
  layers: typeof SHIPPED_CREATOR_ASSETS
  /** Optional accessory ids Lyra can attach per archetype preset. */
  archetypeDefaults: Partial<Record<CreatorArchetypePresetId, { accessoryId?: string | null }>>
}

export const CREATOR_PREVIEW_MANIFEST: CreatorPreviewManifest = {
  layers: SHIPPED_CREATOR_ASSETS,
  archetypeDefaults: {
    enchantress: { accessoryId: "acc-circlet" },
    scholar: { accessoryId: "acc-scarf" },
    shadow: { accessoryId: null },
    knight: { accessoryId: "acc-cape" },
    wanderer: { accessoryId: "acc-scarf" },
    devoted: { accessoryId: null },
  },
}

export interface CreatorPreviewInput {
  appearance: CharacterAppearance
  hair: string
  eyes: string
  skinTone: string
  archetypeId?: string
  accessoryId?: string | null
}

export function resolveCreatorPreview(input: CreatorPreviewInput): {
  layers: CartoonCreatorLayers
  colors: CartoonCreatorColors
} {
  const preset = input.archetypeId as CreatorArchetypePresetId | undefined
  const defaultAccessory =
    preset && CREATOR_PREVIEW_MANIFEST.archetypeDefaults[preset]?.accessoryId !== undefined
      ? CREATOR_PREVIEW_MANIFEST.archetypeDefaults[preset]?.accessoryId
      : undefined
  const accessoryId = input.accessoryId === undefined ? (defaultAccessory ?? null) : input.accessoryId
  return layersForMeta(
    input.appearance,
    { hair: input.hair, eyes: input.eyes, skinTone: input.skinTone },
    accessoryId,
  )
}

export function defaultAccessoryForArchetype(archetypeId?: string): string | null {
  const preset = archetypeId as CreatorArchetypePresetId | undefined
  if (preset && CREATOR_PREVIEW_MANIFEST.archetypeDefaults[preset]?.accessoryId !== undefined) {
    return CREATOR_PREVIEW_MANIFEST.archetypeDefaults[preset]?.accessoryId ?? null
  }
  return null
}

export function listShippedCreatorLayerIds(): string[] {
  const m = CREATOR_PREVIEW_MANIFEST.layers
  return [
    ...m.bodies,
    ...m.hairFront,
    ...m.outfits,
    ...m.accessories,
  ]
}

/** Validate appearance resolves to known body layers (for tests). */
export function previewLayersForAppearance(appearance: CharacterAppearance): CartoonCreatorLayers {
  return resolveCreatorLayers(appearance)
}