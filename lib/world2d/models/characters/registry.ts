import { CHARACTER_MODELS } from "@/lib/world2d/models/characters/catalog"
import type { CharacterModel } from "@/lib/world2d/models/characters/types"

function normalizeId(id: string): string {
  return id.trim().toLowerCase().replace(/_/g, "-")
}

const byId = new Map<string, CharacterModel>()
for (const model of CHARACTER_MODELS) {
  byId.set(normalizeId(model.id), model)
  for (const alias of model.aliases) {
    byId.set(normalizeId(alias), model)
  }
}

export function getCharacterModel(id: string): CharacterModel | null {
  return byId.get(normalizeId(id)) ?? null
}

export function requireCharacterModel(id: string): CharacterModel {
  const model = getCharacterModel(id)
  if (!model) throw new Error(`character_model_missing:${id}`)
  return model
}

export function listCharacterModels(): CharacterModel[] {
  return [...CHARACTER_MODELS]
}

export function listSliceCharacterModels(): CharacterModel[] {
  return CHARACTER_MODELS.filter((model) => model.slice)
}

export function resolveCharacterId(id: string): string | null {
  return getCharacterModel(id)?.id ?? null
}
