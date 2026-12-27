import type { WalkDirection } from "@/lib/world2d/constants"
import {
  characterAnimKey,
  characterTextureKey,
} from "@/lib/world2d/models/characters/anims"
import { requireCharacterModel } from "@/lib/world2d/models/characters/registry"
import type {
  CharacterAnimName,
  CharacterCombatHook,
  CharacterModel,
} from "@/lib/world2d/models/characters/types"

/** Engine-agnostic spawn plan. Adapters apply this to Phaser or any later renderer. */
export type CharacterSpawnPlan = {
  id: string
  model: CharacterModel
  x: number
  y: number
  facing: WalkDirection
  textureKey: string
  idleAnimKey: string
  scale: number
  originX: number
  originY: number
  depth: number
}

export type CharacterPlayback = {
  anim: CharacterAnimName
  facing: WalkDirection
  animKey: string
}

export function planCharacterSpawn(
  id: string,
  x: number,
  y: number,
  facing: WalkDirection = "down",
): CharacterSpawnPlan {
  const model = requireCharacterModel(id)
  return {
    id: model.id,
    model,
    x,
    y,
    facing,
    textureKey: characterTextureKey(model.id, "idle"),
    idleAnimKey: characterAnimKey(model.id, "idle", facing),
    scale: model.frame.scale,
    originX: model.frame.originX,
    originY: model.frame.originY,
    depth: y,
  }
}

export function planCharacterPlayback(
  id: string,
  anim: CharacterAnimName,
  facing: WalkDirection,
): CharacterPlayback {
  const model = requireCharacterModel(id)
  return {
    anim,
    facing,
    animKey: characterAnimKey(model.id, anim, facing),
  }
}

export function combatHookToAnim(hook: CharacterCombatHook): CharacterAnimName {
  return hook
}
