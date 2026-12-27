/**
 * Thin Phaser adapter. Game logic lives in the engine-agnostic modules beside this file.
 * A later engine switch should replace only this adapter.
 */
import type { WalkDirection } from "@/lib/world2d/constants"
import {
  characterAnimKey,
  characterTextureKey,
  createCharacterAnimations,
} from "@/lib/world2d/models/characters/anims"
import { planCharacterLoads } from "@/lib/world2d/models/characters/load-plan"
import {
  authoredWorldCharacter,
  listAuthoredWorldCharacterIds,
} from "@/lib/world2d/models/characters/world-visual"
import {
  combatHookToAnim,
  planCharacterPlayback,
  planCharacterSpawn,
} from "@/lib/world2d/models/characters/spawn"
import type {
  CharacterAnimName,
  CharacterCombatHook,
  CharacterModel,
} from "@/lib/world2d/models/characters/types"

export type CharacterSpriteLike = {
  x: number
  y: number
  setScale: (value: number) => unknown
  setOrigin: (x: number, y: number) => unknown
  setDepth?: (value: number) => unknown
  anims?: { play: (key: string, ignoreIfPlaying?: boolean) => unknown }
}

export type CharacterSceneLike = {
  add: {
    sprite: (x: number, y: number, texture: string, frame?: number) => CharacterSpriteLike
  }
  anims: {
    exists: (key: string) => boolean
    create: (config: {
      key: string
      frames: Array<{ key: string; frame: number }>
      frameRate: number
      repeat: number
    }) => unknown
  }
  load?: {
    spritesheet: (
      key: string,
      url: string,
      config: { frameWidth: number; frameHeight: number },
    ) => unknown
  }
}

export type CharacterHandle = {
  id: string
  model: CharacterModel
  sprite: CharacterSpriteLike
  facing: WalkDirection
  play: (anim: CharacterAnimName, facing?: WalkDirection) => void
  playAttack: () => void
  playHurt: () => void
  playDeath: () => void
  setFacing: (facing: WalkDirection) => void
}

export function queueCharacterModelLoads(
  load: NonNullable<CharacterSceneLike["load"]>,
  ids?: readonly string[],
): void {
  for (const entry of planCharacterLoads(ids)) {
    load.spritesheet(entry.key, entry.url, {
      frameWidth: entry.frameWidth,
      frameHeight: entry.frameHeight,
    })
  }
}

export function spawnCharacter(
  scene: CharacterSceneLike,
  id: string,
  x: number,
  y: number,
  facing: WalkDirection = "down",
): CharacterHandle {
  const plan = planCharacterSpawn(id, x, y, facing)
  createCharacterAnimations(scene.anims, plan.model)
  const sprite = scene.add.sprite(plan.x, plan.y, plan.textureKey, 0)
  sprite.setScale(plan.scale)
  sprite.setOrigin(plan.originX, plan.originY)
  sprite.setDepth?.(plan.depth)

  const handle: CharacterHandle = {
    id: plan.id,
    model: plan.model,
    sprite,
    facing: plan.facing,
    play(anim, nextFacing) {
      if (nextFacing) handle.facing = nextFacing
      const playback = planCharacterPlayback(plan.id, anim, handle.facing)
      sprite.anims?.play(playback.animKey, true)
    },
    playAttack() {
      handle.play("attack")
    },
    playHurt() {
      handle.play("hurt")
    },
    playDeath() {
      handle.play("death")
    },
    setFacing(next) {
      handle.facing = next
    },
  }
  handle.play("idle", facing)
  return handle
}

/** Combat stream hook: trigger attack / hurt / death without owning combat rules. */
export function playCharacterCombatHook(handle: CharacterHandle, hook: CharacterCombatHook): void {
  handle.play(combatHookToAnim(hook))
}

export function queueAuthoredWorldCharacterLoads(
  load: NonNullable<CharacterSceneLike["load"]>,
): void {
  queueCharacterModelLoads(load, listAuthoredWorldCharacterIds())
}

export function createAuthoredWorldCharacterAnimations(
  anims: CharacterSceneLike["anims"],
): void {
  for (const id of listAuthoredWorldCharacterIds()) {
    const model = authoredWorldCharacter(id)
    if (model) createCharacterAnimations(anims, model)
  }
}

export function authoredWorldTextureKeys(): string[] {
  return listAuthoredWorldCharacterIds().flatMap((id) => [
    characterTextureKey(id, "idle"),
    characterTextureKey(id, "walk"),
    characterTextureKey(id, "attack"),
    characterTextureKey(id, "hurt"),
    characterTextureKey(id, "death"),
  ])
}

/** Place an authored world NPC. Returns null when the id still uses Lyra sheets or the marker. */
export function spawnAuthoredWorldNpc(
  scene: CharacterSceneLike,
  npcId: string,
  x: number,
  y: number,
  facing: WalkDirection = "down",
): CharacterSpriteLike | null {
  const model = authoredWorldCharacter(npcId)
  if (!model) return null
  createCharacterAnimations(scene.anims, model)
  const sprite = scene.add.sprite(x, y, characterTextureKey(model.id, "idle"), 0)
  sprite.setScale(model.frame.scale)
  sprite.setOrigin(model.frame.originX, model.frame.originY)
  sprite.setDepth?.(y)
  sprite.anims?.play(characterAnimKey(model.id, "idle", facing), true)
  return sprite
}

export function playAuthoredWorldNpcAnim(
  sprite: CharacterSpriteLike,
  npcId: string,
  anim: CharacterAnimName,
  facing: WalkDirection,
): boolean {
  const model = authoredWorldCharacter(npcId)
  if (!model) return false
  sprite.anims?.play(characterAnimKey(model.id, anim, facing), true)
  return true
}
