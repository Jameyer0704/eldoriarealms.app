import type { WalkDirection } from "@/lib/world2d/constants"
import { WALK_DIRECTIONS, WALK_FRAMES_PER_DIRECTION } from "@/lib/world2d/constants"

export const PLAYER_WALK_V2_URL = "/world/sprites/v1.1/player-walk-v2.png"
export const PLAYER_IDLE_URL = "/world/sprites/v1.1/player-idle-v2.png"
export const PLAYER_WALK_TEXTURE = "player-walk-v2"
export const PLAYER_IDLE_TEXTURE = "player-idle-v2"

export const PLAYER_WALK_SHEET = {
  file: "player-walk-v2.png",
  width: 256,
  height: 384,
  columns: 4,
  rows: 4,
  framesPerDirection: 4,
} as const

/** 4-frame idle cycle derived from Lyra player-idle.png with a 1px breath bob. */
export const PLAYER_IDLE_SHEET = {
  file: "player-idle-v2.png",
  width: 256,
  height: 384,
  columns: 4,
  rows: 4,
  framesPerDirection: 4,
} as const

export const PLAYER_IDLE_FRAME_GAP = {
  requiredPerDirection: 4,
  presentPerDirection: PLAYER_IDLE_SHEET.framesPerDirection,
  missingPerDirection: 0,
  missingTotal: 0,
  directions: [...WALK_DIRECTIONS],
  note: "player-idle-v2.png has 4 idle frames per direction, derived from Lyra player-idle.png.",
} as const

export function playerWalkAnimKey(facing: WalkDirection): string {
  return `player-walk-v2-${facing}`
}

export function playerIdleAnimKey(facing: WalkDirection): string {
  return `player-idle-v2-${facing}`
}

export function walkFramesForDirection(facing: WalkDirection): number[] {
  const row = WALK_DIRECTIONS.indexOf(facing)
  const start = Math.max(0, row) * WALK_FRAMES_PER_DIRECTION
  return [start, start + 1, start + 2, start + 3]
}

export function idleFramesForDirection(facing: WalkDirection): number[] {
  return walkFramesForDirection(facing)
}

export function idleFrameForDirection(facing: WalkDirection): number {
  return idleFramesForDirection(facing)[0] ?? 0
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

export function createPlayerWalkV2Animations(anims: AnimManagerLike): void {
  for (const facing of WALK_DIRECTIONS) {
    const walkKey = playerWalkAnimKey(facing)
    if (!anims.exists(walkKey)) {
      anims.create({
        key: walkKey,
        frames: walkFramesForDirection(facing).map((frame) => ({
          key: PLAYER_WALK_TEXTURE,
          frame,
        })),
        frameRate: 8,
        repeat: -1,
      })
    }
    const idleKey = playerIdleAnimKey(facing)
    if (!anims.exists(idleKey)) {
      anims.create({
        key: idleKey,
        frames: idleFramesForDirection(facing).map((frame) => ({
          key: PLAYER_IDLE_TEXTURE,
          frame,
        })),
        frameRate: 4,
        repeat: -1,
      })
    }
  }
}
