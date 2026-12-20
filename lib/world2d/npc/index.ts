import type Phaser from "phaser"
import { ART_SPRITE_SCALE } from "@/lib/world2d/constants"
import { depthFromFeetY, NPC_MARKER_TEXTURE } from "@/lib/world2d/sprites-v1"
import {
  createNpcBehaviorState,
  NPC_TALK_RANGE_PX,
  stepNpcBehavior,
  type NpcBehaviorState,
} from "@/lib/world2d/npc/behavior"
import { parseNpcSpawns, type ParsedNpcSpawn } from "@/lib/world2d/npc/parse"
import { nearestInRange } from "@/lib/world2d/npc/proximity"
import {
  NPC_SHEET_FILES,
  npcAnimationDefs,
  npcIdleAnimKey,
  npcIdleTextureKey,
  npcSheetKeyFor,
  npcSheetUrl,
  npcWalkAnimKey,
  npcWalkTextureKey,
  type NpcSheetKey,
} from "@/lib/world2d/npc/sprites"
import { collisionGridFromMap } from "@/lib/world2d/npc/tiled"
import { buildNpcTalkContext, type NpcTalkContext } from "@/lib/world2d/npc/context"

export type { NpcTalkContext }
export { buildNpcTalkContext, parseNpcSpawns, nearestInRange, stepNpcBehavior, createNpcBehaviorState }
export { collisionGridFromMap } from "@/lib/world2d/npc/tiled"

export type NpcActor = {
  id: string
  npcId: string
  sprite: Phaser.GameObjects.Sprite | { x: number; y: number; setDepth?: (d: number) => void }
  x: number
  y: number
  state: NpcBehaviorState
  spawn: ParsedNpcSpawn
}

export type SpawnNpcsHandle = {
  update: (dt: number, player: { x: number; y: number }) => void
  nearest: (
    player: { x: number; y: number },
    rangePx: number,
  ) => { npcId: string; x: number; y: number; context?: NpcTalkContext } | null
  actors: NpcActor[]
}

type SceneLike = Phaser.Scene & {
  add: Phaser.GameObjects.GameObjectFactory
  textures: Phaser.Textures.TextureManager
  anims: Phaser.Animations.AnimationManager
  load?: Phaser.Loader.LoaderPlugin
}

function ensureNpcTextures(scene: SceneLike): void {
  const load = scene.load
  if (!load) return
  let queued = false
  for (const [sheet, files] of Object.entries(NPC_SHEET_FILES) as Array<
    [NpcSheetKey, { walk: string; idle: string }]
  >) {
    const walkKey = npcWalkTextureKey(sheet)
    const idleKey = npcIdleTextureKey(sheet)
    if (!scene.textures.exists(walkKey)) {
      load.spritesheet(walkKey, npcSheetUrl(files.walk), {
        frameWidth: 64,
        frameHeight: 96,
      })
      queued = true
    }
    if (!scene.textures.exists(idleKey)) {
      load.spritesheet(idleKey, npcSheetUrl(files.idle), {
        frameWidth: 64,
        frameHeight: 96,
      })
      queued = true
    }
  }
  if (queued && typeof load.start === "function" && !load.isLoading?.()) {
    try {
      load.start()
    } catch {
      // Host preload owns the loader; textures appear on the next map boot.
    }
  }
}

function ensureNpcAnims(scene: SceneLike, sheet: NpcSheetKey): void {
  for (const def of npcAnimationDefs(sheet)) {
    if (scene.anims.exists(def.key)) continue
    scene.anims.create({
      key: def.key,
      frames: def.frames,
      frameRate: def.frameRate,
      repeat: def.repeat,
    })
  }
}

function playNpcAnim(
  sprite: Phaser.GameObjects.Sprite,
  sheet: NpcSheetKey | null,
  facing: NpcBehaviorState["facing"],
  walking: boolean,
): void {
  if (!sheet || !sprite.anims) return
  const key = walking ? npcWalkAnimKey(sheet, facing) : npcIdleAnimKey(sheet, facing)
  if (sprite.scene?.anims?.exists(key)) sprite.anims.play(key, true)
}

/**
 * Spawn NPCs from Tiled `npc` (and `quest_giver`) objects.
 * Contract: spawnNpcs(scene, map, objects) -> { update(dt, player), nearest(player, rangePx) }
 */
export function spawnNpcs(scene: SceneLike, map: unknown, objects: unknown): SpawnNpcsHandle {
  ensureNpcTextures(scene)
  const collision = collisionGridFromMap(map)
  const spawns = parseNpcSpawns(map, objects)
  const actors: NpcActor[] = []

  for (const spawn of spawns) {
    const sheet = npcSheetKeyFor(spawn.npcId, spawn.sprite)
    if (sheet) ensureNpcAnims(scene, sheet)
    const texture =
      sheet && scene.textures.exists(npcIdleTextureKey(sheet))
        ? npcIdleTextureKey(sheet)
        : sheet && scene.textures.exists(npcWalkTextureKey(sheet))
          ? npcWalkTextureKey(sheet)
          : scene.textures.exists(NPC_MARKER_TEXTURE)
            ? NPC_MARKER_TEXTURE
            : sheet
              ? npcIdleTextureKey(sheet)
              : NPC_MARKER_TEXTURE

    const sprite = scene.add.sprite(spawn.x, spawn.y, texture, 0)
    sprite.setScale(ART_SPRITE_SCALE)
    sprite.setOrigin(0.5, 1)
    sprite.setDepth(depthFromFeetY(spawn.y))
    playNpcAnim(sprite, sheet, "down", false)

    const state = createNpcBehaviorState({
      behavior: spawn.behavior,
      x: spawn.x,
      y: spawn.y,
      radiusTiles: spawn.radiusTiles,
      path: spawn.path,
    })

    actors.push({
      id: spawn.npcId,
      npcId: spawn.npcId,
      sprite,
      x: spawn.x,
      y: spawn.y,
      state,
      spawn,
    })
  }

  const sceneWithNpcs = scene as SceneLike & { world2dNpcActors?: NpcActor[] }
  sceneWithNpcs.world2dNpcActors = actors

  return {
    actors,
    update(dt: number, player: { x: number; y: number }) {
      for (const actor of actors) {
        actor.state = stepNpcBehavior(actor.state, {
          dtMs: dt,
          player,
          playerRangePx: NPC_TALK_RANGE_PX,
          collision,
        })
        actor.x = actor.state.x
        actor.y = actor.state.y
        const sprite = actor.sprite as Phaser.GameObjects.Sprite
        if (typeof sprite.setPosition === "function") sprite.setPosition(actor.x, actor.y)
        else {
          sprite.x = actor.x
          sprite.y = actor.y
        }
        if (typeof sprite.setDepth === "function") sprite.setDepth(depthFromFeetY(actor.y))
        const sheet = npcSheetKeyFor(actor.npcId, actor.spawn.sprite)
        const walking = actor.state.mode === "walk"
        if (sheet && typeof sprite.setTexture === "function") {
          const nextTex = walking ? npcWalkTextureKey(sheet) : npcIdleTextureKey(sheet)
          if (scene.textures.exists(nextTex)) sprite.setTexture(nextTex)
        }
        playNpcAnim(sprite, sheet, actor.state.facing, walking)
      }
    },
    nearest(player: { x: number; y: number }, rangePx: number) {
      const hit = nearestInRange(actors, player, rangePx)
      if (!hit) return null
      return { npcId: hit.actor.npcId, x: hit.actor.x, y: hit.actor.y }
    },
  }
}

export function queueNpcSpriteLoads(load: Phaser.Loader.LoaderPlugin): void {
  for (const [sheet, files] of Object.entries(NPC_SHEET_FILES) as Array<
    [NpcSheetKey, { walk: string; idle: string }]
  >) {
    load.spritesheet(npcWalkTextureKey(sheet), npcSheetUrl(files.walk), {
      frameWidth: 64,
      frameHeight: 96,
    })
    load.spritesheet(npcIdleTextureKey(sheet), npcSheetUrl(files.idle), {
      frameWidth: 64,
      frameHeight: 96,
    })
  }
}

export function createNpcAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const sheet of Object.keys(NPC_SHEET_FILES) as NpcSheetKey[]) {
    for (const def of npcAnimationDefs(sheet)) {
      if (anims.exists(def.key)) continue
      anims.create(def)
    }
  }
}

export function npcContextForActor(
  actor: { npcId: string },
  mapId: string,
  locationId: string,
  memory?: unknown,
): NpcTalkContext {
  return buildNpcTalkContext({ npcId: actor.npcId, mapId, locationId, memory })
}
