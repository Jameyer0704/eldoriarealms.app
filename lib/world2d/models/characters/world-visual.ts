import { getCharacterModel, listSliceCharacterModels } from "@/lib/world2d/models/characters/registry"
import type { CharacterModel } from "@/lib/world2d/models/characters/types"

const AUTHORED_SHEET_PREFIX = "/game/sprites/characters/"

/** Slice models with dedicated world sheets. Lyra-bound NPCs stay on the existing sprite path. */
export function authoredWorldCharacter(npcId: string): CharacterModel | null {
  const model = getCharacterModel(npcId)
  if (!model?.slice) return null
  if (!model.sheets.walk.src.startsWith(AUTHORED_SHEET_PREFIX)) return null
  return model
}

export function listAuthoredWorldCharacterIds(): string[] {
  return listSliceCharacterModels()
    .filter((model) => model.sheets.walk.src.startsWith(AUTHORED_SHEET_PREFIX))
    .map((model) => model.id)
}
