import { characterTextureKey } from "@/lib/world2d/models/characters/anims"
import {
  listCharacterModels,
  requireCharacterModel,
} from "@/lib/world2d/models/characters/registry"
import type { CharacterAnimName, CharacterModel } from "@/lib/world2d/models/characters/types"

export type CharacterLoadEntry = {
  key: string
  url: string
  frameWidth: number
  frameHeight: number
  cols: number
  rows: number
}

function entriesFor(model: CharacterModel): CharacterLoadEntry[] {
  return (Object.keys(model.sheets) as CharacterAnimName[]).map((anim) => {
    const sheet = model.sheets[anim]
    return {
      key: characterTextureKey(model.id, anim),
      url: sheet.src,
      frameWidth: sheet.frameW,
      frameHeight: sheet.frameH,
      cols: sheet.cols,
      rows: sheet.rows,
    }
  })
}

/** Engine-agnostic list of sprite sheets a host must load before spawn. */
export function planCharacterLoads(ids?: readonly string[]): CharacterLoadEntry[] {
  const models = ids?.length
    ? [...new Map(ids.map((id) => {
        const model = requireCharacterModel(id)
        return [model.id, model] as const
      })).values()]
    : listCharacterModels()
  return models.flatMap(entriesFor)
}
