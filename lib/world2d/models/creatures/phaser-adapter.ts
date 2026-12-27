import {
  CREATURE_DISPLAY_SCALE,
  CREATURE_MODELS,
  CREATURE_ORIGIN,
  creatureAnimKey,
} from "@/lib/world2d/models/creatures/registry"
import { CREATURE_ANIMS, CREATURE_DIRECTIONS } from "@/lib/world2d/models/creatures/types"

type LoaderLike = {
  spritesheet: (
    key: string,
    url: string,
    frame: { frameWidth: number; frameHeight: number },
  ) => unknown
}

type AnimManagerLike = {
  exists: (key: string) => boolean
  create: (config: {
    key: string
    frames: Array<{ key: string; frame: number }>
    frameRate: number
    repeat: number
  }) => unknown
}

export function creatureTextureKey(id: string): string {
  return `creature-${id}`
}

export function queueCreatureSpriteLoads(load: LoaderLike): string[] {
  const keys: string[] = []
  for (const model of CREATURE_MODELS) {
    const key = creatureTextureKey(model.id)
    load.spritesheet(key, model.sheetUrl, {
      frameWidth: model.frameWidth,
      frameHeight: model.frameHeight,
    })
    keys.push(key)
  }
  return keys
}

export function createCreatureAnimations(anims: AnimManagerLike): void {
  for (const model of CREATURE_MODELS) {
    const textureKey = creatureTextureKey(model.id)
    for (const animName of CREATURE_ANIMS) {
      for (const dir of CREATURE_DIRECTIONS) {
        const def = model.anims[animName][dir]
        if (anims.exists(def.key)) continue
        anims.create({
          key: def.key,
          frames: def.frames.map((frame) => ({ key: textureKey, frame })),
          frameRate: def.frameRate,
          repeat: def.repeat,
        })
      }
    }
  }
}

export function spawnCreatureSprite(
  scene: {
    add: {
      sprite: (
        x: number,
        y: number,
        texture: string,
        frame?: number,
      ) => {
        setScale: (s: number) => unknown
        setOrigin: (x: number, y: number) => unknown
        setDepth: (d: number) => unknown
        anims?: { play: (key: string, ignoreIfPlaying?: boolean) => unknown }
      }
    }
    textures?: { exists: (key: string) => boolean }
    anims?: { exists: (key: string) => boolean }
  },
  creatureId: string,
  x: number,
  y: number,
  facing: (typeof CREATURE_DIRECTIONS)[number] = "down",
) {
  const textureKey = creatureTextureKey(creatureId)
  if (scene.textures && !scene.textures.exists(textureKey)) return null
  const sprite = scene.add.sprite(x, y, textureKey, 0)
  sprite.setScale(CREATURE_DISPLAY_SCALE)
  sprite.setOrigin(CREATURE_ORIGIN.x, CREATURE_ORIGIN.y)
  sprite.setDepth(y)
  const idleKey = creatureAnimKey(creatureId, "idle", facing)
  if (scene.anims?.exists(idleKey)) sprite.anims?.play(idleKey, true)
  return sprite
}
