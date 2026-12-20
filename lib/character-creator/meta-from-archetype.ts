import type { CharacterMeta } from "@/lib/game/character-meta"
import { ARCHETYPE_DEFAULT_BACKGROUND } from "@/lib/game/story-picks"
import { presetAppearance, presetLegacyLook } from "@/lib/game/appearance"
import { selectionForPreset } from "@/lib/content/hero"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import { defaultAccessoryForArchetype } from "@/lib/character-creator/preview-manifest"

export function metaFromArchetypePreset(
  archetypeId: string,
  title: string,
): CharacterMeta {
  const legacy = presetLegacyLook(archetypeId)
  const appearance = presetAppearance(archetypeId)
  const preset = STORY_ARCHETYPES.find((row) => row.id === archetypeId)?.preset
  return {
    gender: preset?.gender ?? "woman",
    pronouns: preset?.pronouns ?? "she/her",
    hair: legacy.hair,
    eyes: legacy.eyes,
    skinTone: legacy.skinTone,
    palette: legacy.palette,
    style: legacy.style,
    archetypeTitle: title,
    archetypeId,
    loveInterest: "anyone",
    storyBackground: ARCHETYPE_DEFAULT_BACKGROUND[archetypeId] ?? "everyfolk",
    storyHeart: "balanced",
    appearance,
    hero: selectionForPreset(archetypeId),
    accessoryId: defaultAccessoryForArchetype(archetypeId),
  }
}
