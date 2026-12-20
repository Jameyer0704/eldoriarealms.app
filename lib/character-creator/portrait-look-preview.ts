import type { PortraitLook } from "@/components/character-portrait-preview"
import type { CreatorPreviewInput } from "@/lib/character-creator/preview-manifest"
import { presetAppearance } from "@/lib/game/appearance"

export function creatorPreviewFromPortraitLook(look: PortraitLook): CreatorPreviewInput {
  const base = presetAppearance("enchantress")
  const appearance = {
    ...base,
    ...(look.lineage ? { lineage: look.lineage } : {}),
    ...(look.hairStyle ? { hairStyle: look.hairStyle } : {}),
    ...(look.hairLength ? { hairLength: look.hairLength } : {}),
    ...(look.eyeShape ? { eyeShape: look.eyeShape } : {}),
    ...(look.attire ? { attire: look.attire } : {}),
    ...(look.features ? { features: look.features } : {}),
    ...(look.gender === "man"
      ? { presentation: "masculine" as const }
      : look.gender === "nonbinary"
        ? { presentation: "androgynous" as const }
        : {}),
  }
  return {
    appearance,
    hair: look.hair ?? "Auburn",
    eyes: look.eyes ?? "Green",
    skinTone: look.skinTone ?? "Warm beige",
    archetypeId: undefined,
    ...(look.accessoryId !== undefined ? { accessoryId: look.accessoryId } : {}),
  }
}