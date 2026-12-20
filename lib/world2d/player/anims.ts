import type { WalkDirection } from "@/lib/world2d/constants"
import { WALK_DIRECTIONS, WALK_FRAMES_PER_DIRECTION } from "@/lib/world2d/constants"

export const PLAYER_WALK_V2_URL = "/world/sprites/v1.1/player-walk-v2.png"
export const PLAYER_IDLE_URL = "/world/sprites/v1.1/player-idle.png"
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

/** sprites-v1 player-idle.png is 256×96: one frame per direction, not a 4-frame cycle. */
export const PLAYER_IDLE_SHEET = {
  file: "player-idle.png",
  width: 256,
  height: 96,
  columns: 4,
  rows: 1,
  framesPerDirection: 1,
} as const

export const PLAYER_IDLE_FRAME_GAP = {
  requiredPerDirection: 4,
  presentPerDirection: PLAYER_IDLE_SHEET.framesPerDirection,
  missingPerDirection: 3,
  missingTotal: 12,
  directions: [...WALK_DIRECTIONS],
  note: "player-idle.png has 4 frames total (down/left/right/up). Walk-v2 has 4 frames per direction.",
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

export function idleFrameForDirection(facing: WalkDirection): number {
  return Math.max(0, WALK_DIRECTIONS.indexOf(facing))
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
        frames: [{ key: PLAYER_IDLE_TEXTURE, frame: idleFrameForDirection(facing) }],
        frameRate: 1,
        repeat: 0,
      })
    }
  }
}
