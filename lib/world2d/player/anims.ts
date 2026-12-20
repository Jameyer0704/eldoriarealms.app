import type { WalkDirection } from "@/lib/world2d/constants"
import { WALK_DIRECTIONS, WALK_FRAMES_PER_DIRECTION } from "@/lib/world2d/constants"

export const PLAYER_WALK_V2_URL = "/world/sprites/v1.1/player-walk-v2.png"
export const PLAYER_IDLE_FALLBACK_URL = "/world/sprites/v1/player-idle.png"
export const PLAYER_IDLE_V14_URL = "/world/sprites/v1.4/player-idle.png"
export const PLAYER_WALK_TEXTURE = "player-walk-v2"
export const PLAYER_IDLE_TEXTURE = "player-idle"

export const PLAYER_WALK_SHEET = {
  file: "player-walk-v2.png",
  width: 256,
  height: 384,
  columns: 4,
  rows: 4,
  framesPerDirection: 4,
} as const

export type PlayerIdleSheet = {
  url: string
  file: string
  width: number
  height: number
  columns: number
  rows: number
  framesPerDirection: number
}

/** Shipped idle is 1 frame per direction until sprites-v1.4 lands. */
export const PLAYER_IDLE_FALLBACK_SHEET: PlayerIdleSheet = {
  url: PLAYER_IDLE_FALLBACK_URL,
  file: "player-idle.png",
  width: 256,
  height: 96,
  columns: 4,
  rows: 1,
  framesPerDirection: 1,
}

/** 4-frame idle sheets coming as sprites-v1.4/. */
export const PLAYER_IDLE_V14_SHEET: PlayerIdleSheet = {
  url: PLAYER_IDLE_V14_URL,
  file: "player-idle.png",
  width: 256,
  height: 384,
  columns: 4,
  rows: 4,
  framesPerDirection: 4,
}

export const PLAYER_IDLE_SHEET = PLAYER_IDLE_FALLBACK_SHEET

/** Back-compat alias for the fallback idle URL. */
export const PLAYER_IDLE_URL = PLAYER_IDLE_FALLBACK_URL

export const PLAYER_IDLE_FRAME_GAP = {
  requiredPerDirection: 4,
  presentPerDirection: PLAYER_IDLE_FALLBACK_SHEET.framesPerDirection,
  missingPerDirection: 3,
  missingTotal: 12,
  directions: [...WALK_DIRECTIONS],
  note: "player-idle.png is 1 frame per direction (256x96). sprites-v1.4 idle is used when that sheet is present.",
} as const

let activePlayerIdleSheet: PlayerIdleSheet = PLAYER_IDLE_FALLBACK_SHEET

export function resolvePlayerIdleSheet(v14Present: boolean): PlayerIdleSheet {
  return v14Present ? PLAYER_IDLE_V14_SHEET : PLAYER_IDLE_FALLBACK_SHEET
}

export function setActivePlayerIdleSheet(sheet: PlayerIdleSheet): void {
  activePlayerIdleSheet = sheet
}

export function getActivePlayerIdleSheet(): PlayerIdleSheet {
  return activePlayerIdleSheet
}

export async function probePlayerIdleV14Present(
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const head = await fetchImpl(PLAYER_IDLE_V14_URL, { method: "HEAD" })
    if (head.ok) return true
    if (head.status !== 405 && head.status !== 501) return false
    const get = await fetchImpl(PLAYER_IDLE_V14_URL, { method: "GET" })
    return get.ok
  } catch {
    return false
  }
}

export function playerWalkAnimKey(facing: WalkDirection): string {
  return `player-walk-v2-${facing}`
}

export function playerIdleAnimKey(facing: WalkDirection): string {
  return `player-idle-${facing}`
}

export function walkFramesForDirection(facing: WalkDirection): number[] {
  const row = WALK_DIRECTIONS.indexOf(facing)
  const start = Math.max(0, row) * WALK_FRAMES_PER_DIRECTION
  return [start, start + 1, start + 2, start + 3]
}

export function idleFramesForDirection(
  facing: WalkDirection,
  sheet: PlayerIdleSheet = getActivePlayerIdleSheet(),
): number[] {
  const row = Math.max(0, WALK_DIRECTIONS.indexOf(facing))
  if (sheet.framesPerDirection <= 1) return [row]
  const start = row * sheet.framesPerDirection
  return Array.from({ length: sheet.framesPerDirection }, (_, index) => start + index)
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

export function createPlayerWalkV2Animations(
  anims: AnimManagerLike,
  idleSheet: PlayerIdleSheet = getActivePlayerIdleSheet(),
): void {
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
      const frames = idleFramesForDirection(facing, idleSheet)
      anims.create({
        key: idleKey,
        frames: frames.map((frame) => ({
          key: PLAYER_IDLE_TEXTURE,
          frame,
        })),
        frameRate: frames.length > 1 ? 4 : 1,
        repeat: frames.length > 1 ? -1 : 0,
      })
    }
  }
}
