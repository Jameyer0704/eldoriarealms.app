import type Phaser from "phaser"
import {
  ART_SPRITE_SCALE,
  WALK_FRAME_HEIGHT,
  WALK_FRAME_WIDTH,
  type WalkDirection,
} from "@/lib/world2d/constants"
import {
  createPlayerWalkV2Animations,
  getActivePlayerIdleSheet,
  PLAYER_IDLE_TEXTURE,
  PLAYER_WALK_TEXTURE,
  PLAYER_WALK_V2_URL,
  playerIdleAnimKey,
  playerWalkAnimKey,
} from "@/lib/world2d/player/anims"
import {
  facingFromVector,
  integrateVelocity,
  normalizeMoveVector,
  playerMoveSpeed,
  type Vec2,
} from "@/lib/world2d/player/movement"
import { COLLISION_BODY_HEIGHT, COLLISION_BODY_WIDTH } from "@/lib/world2d/player/collision"

export type PlayerSpawn = {
  x: number
  y: number
  facing?: WalkDirection
}

export type PlayerHandle = {
  sprite: Phaser.Physics.Arcade.Sprite
  update: (dt: number) => void
  setInput: (v: Vec2) => void
  setRunning: (running: boolean) => void
  getFacing: () => WalkDirection
  getVelocity: () => Vec2
}

export function queuePlayerSpriteLoads(load: Phaser.Loader.LoaderPlugin): void {
  load.spritesheet(PLAYER_WALK_TEXTURE, PLAYER_WALK_V2_URL, {
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
  })
  const idle = getActivePlayerIdleSheet()
  load.spritesheet(PLAYER_IDLE_TEXTURE, idle.url, {
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
  })
}

export function applyPlayerBody(sprite: Phaser.Physics.Arcade.Sprite): void {
  sprite.setScale(ART_SPRITE_SCALE)
  sprite.setOrigin(0.5, 1)
  const body = sprite.body
  if (!body) return
  const bw = COLLISION_BODY_WIDTH / ART_SPRITE_SCALE
  const bh = COLLISION_BODY_HEIGHT / ART_SPRITE_SCALE
  body.setSize(bw, bh)
  // Body sits on the feet so arcade colliders stop the occupied tile, including water.
  body.setOffset((WALK_FRAME_WIDTH - bw) / 2, WALK_FRAME_HEIGHT - bh)
  sprite.setCollideWorldBounds(true)
}

export function createPlayer(
  scene: Phaser.Scene,
  _map: unknown,
  spawn: PlayerSpawn,
): PlayerHandle {
  createPlayerWalkV2Animations(scene.anims, getActivePlayerIdleSheet())
  const facing0 = spawn.facing ?? "down"
  const sprite = scene.physics.add.sprite(spawn.x, spawn.y, PLAYER_WALK_TEXTURE, 0)
  applyPlayerBody(sprite)
  sprite.setDepth(sprite.y)
  sprite.anims.play(playerIdleAnimKey(facing0), true)

  let input: Vec2 = { x: 0, y: 0 }
  let velocity: Vec2 = { x: 0, y: 0 }
  let facing: WalkDirection = facing0
  let running = false

  return {
    sprite,
    setInput(v) {
      input = normalizeMoveVector(v.x, v.y)
    },
    setRunning(next) {
      running = next
    },
    getFacing() {
      return facing
    },
    getVelocity() {
      return { ...velocity }
    },
    update(dtMs: number) {
      const dt = Math.min(0.05, Math.max(0, dtMs / 1000))
      velocity = integrateVelocity(velocity, input, dt, playerMoveSpeed(running))
      sprite.setVelocity(velocity.x, velocity.y)
      const moving = Math.hypot(velocity.x, velocity.y) > 8 || input.x !== 0 || input.y !== 0
      if (moving) {
        facing = facingFromVector(input.x || velocity.x, input.y || velocity.y, facing)
        sprite.anims.play(playerWalkAnimKey(facing), true)
      } else {
        sprite.anims.play(playerIdleAnimKey(facing), true)
      }
      sprite.setDepth(sprite.y)
    },
  }
}

export {
  PLAYER_IDLE_FRAME_GAP,
  PLAYER_IDLE_SHEET,
  PLAYER_WALK_SHEET,
} from "@/lib/world2d/player/anims"
