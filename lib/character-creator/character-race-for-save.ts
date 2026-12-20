import type { CharacterMeta } from "@/lib/game/character-meta"
import { lineageToCharacterRace } from "@/lib/game/appearance"
import type { CharacterRace } from "@/lib/types"

/** Race persisted on the player row — from explicit pick (advanced) or appearance lineage (guided). */
export function characterRaceForCreateCharacter(
  meta: CharacterMeta | undefined,
  fallbackRace: CharacterRace,
): CharacterRace {
  const lineage = meta?.appearance?.lineage
  if (lineage) return lineageToCharacterRace(lineage)
  return fallbackRace
}