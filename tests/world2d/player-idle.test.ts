import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  PLAYER_IDLE_FALLBACK_URL,
  PLAYER_IDLE_FRAME_GAP,
  PLAYER_IDLE_V14_URL,
  PLAYER_WALK_V2_URL,
  idleFramesForDirection,
  resolvePlayerIdleSheet,
} from "@/lib/world2d/player/anims"

function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)
const playerSrc = readFileSync(path.join(process.cwd(), "lib/world2d/player/index.ts"), "utf8")

describe("world2d player idle sheets", () => {
  it("falls back to the 1-frame 256x96 player idle when sprites-v1.4 is absent", () => {
    const sheet = resolvePlayerIdleSheet(false)
    expect(sheet.url).toBe("/world/sprites/v1/player-idle.png")
    expect(sheet.url).toBe(PLAYER_IDLE_FALLBACK_URL)
    expect(sheet.width).toBe(256)
    expect(sheet.height).toBe(96)
    expect(sheet.columns).toBe(4)
    expect(sheet.rows).toBe(1)
    expect(sheet.framesPerDirection).toBe(1)
    expect(idleFramesForDirection("down", sheet)).toEqual([0])
    expect(idleFramesForDirection("left", sheet)).toEqual([1])
    expect(idleFramesForDirection("right", sheet)).toEqual([2])
    expect(idleFramesForDirection("up", sheet)).toEqual([3])
    expect(PLAYER_IDLE_FRAME_GAP.presentPerDirection).toBe(1)
    expect(PLAYER_IDLE_FRAME_GAP.missingPerDirection).toBe(3)
    expect(PLAYER_IDLE_FRAME_GAP.missingTotal).toBe(12)
  })

  it("picks up the 4-frame sprites-v1.4 idle sheet when it is present", () => {
    const sheet = resolvePlayerIdleSheet(true)
    expect(sheet.url).toBe("/world/sprites/v1.4/player-idle.png")
    expect(sheet.url).toBe(PLAYER_IDLE_V14_URL)
    expect(sheet.width).toBe(256)
    expect(sheet.height).toBe(384)
    expect(sheet.framesPerDirection).toBe(4)
    expect(idleFramesForDirection("down", sheet)).toEqual([0, 1, 2, 3])
    expect(idleFramesForDirection("up", sheet)).toEqual([12, 13, 14, 15])
  })

  it("ships the 1-frame player idle and walk-v2, and does not treat Pell as the hero", () => {
    const idlePath = path.join(process.cwd(), "public/world/sprites/v1/player-idle.png")
    const walkPath = path.join(process.cwd(), "public/world/sprites/v1.1/player-walk-v2.png")
    expect(existsSync(idlePath)).toBe(true)
    expect(pngSize(idlePath)).toEqual({ width: 256, height: 96 })
    expect(existsSync(walkPath)).toBe(true)
    expect(pngSize(walkPath)).toEqual({ width: 256, height: 384 })
    expect(PLAYER_WALK_V2_URL).toBe("/world/sprites/v1.1/player-walk-v2.png")
    expect(playerSrc).not.toMatch(/pell/i)
    expect(host).not.toMatch(/pell/i)
    expect(playerSrc).not.toContain("player-idle-v2")
    expect(host).toContain("resolvePlayerIdleSheet")
    expect(host).toContain("probePlayerIdleV14Present")
    const animsSrc = readFileSync(path.join(process.cwd(), "lib/world2d/player/anims.ts"), "utf8")
    expect(animsSrc).toContain(PLAYER_IDLE_V14_URL)
    expect(animsSrc).toContain(PLAYER_IDLE_FALLBACK_URL)
  })
})
