import { describe, expect, it } from "vitest"
import {
  facingFromVector,
  integrateVelocity,
  normalizeMoveVector,
  pathSteerVector,
  PLAYER_MAX_SPEED,
  PLAYER_RUN_SPEED,
  playerMoveSpeed,
  stepPosition,
} from "@/lib/world2d/player/movement"
import { combineMoveVectors, vectorFromKeyboard } from "@/lib/world2d/input"
import { PLAYER_IDLE_FRAME_GAP, PLAYER_WALK_SHEET, walkFramesForDirection } from "@/lib/world2d/player/anims"

describe("world2d player movement", () => {
  it("normalizes diagonal input so speed matches cardinal speed", () => {
    const diagonal = normalizeMoveVector(1, 1)
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1, 5)
    const keys = vectorFromKeyboard({ right: true, down: true })
    expect(Math.hypot(keys.x, keys.y)).toBeCloseTo(1, 5)
    const combined = combineMoveVectors(keys, { x: 0, y: 0 })
    expect(Math.hypot(combined.x, combined.y)).toBeCloseTo(1, 5)
  })

  it("accelerates toward max speed and decelerates to rest", () => {
    let velocity = { x: 0, y: 0 }
    for (let i = 0; i < 8; i++) {
      velocity = integrateVelocity(velocity, { x: 1, y: 0 }, 1 / 60)
    }
    expect(velocity.x).toBeGreaterThan(20)
    expect(velocity.x).toBeLessThanOrEqual(PLAYER_MAX_SPEED)

    for (let i = 0; i < 30; i++) {
      velocity = integrateVelocity(velocity, { x: 1, y: 0 }, 1 / 60)
    }
    expect(velocity.x).toBeCloseTo(PLAYER_MAX_SPEED, 4)

    for (let i = 0; i < 40; i++) {
      velocity = integrateVelocity(velocity, { x: 0, y: 0 }, 1 / 60)
    }
    expect(Math.hypot(velocity.x, velocity.y)).toBeLessThan(1)
  })

  it("runs faster than walk speed while Shift is held", () => {
    expect(PLAYER_RUN_SPEED).toBeGreaterThan(PLAYER_MAX_SPEED)
    expect(playerMoveSpeed(false)).toBe(PLAYER_MAX_SPEED)
    expect(playerMoveSpeed(true)).toBe(PLAYER_RUN_SPEED)

    let walk = { x: 0, y: 0 }
    let run = { x: 0, y: 0 }
    for (let i = 0; i < 40; i++) {
      walk = integrateVelocity(walk, { x: 1, y: 0 }, 1 / 60, playerMoveSpeed(false))
      run = integrateVelocity(run, { x: 1, y: 0 }, 1 / 60, playerMoveSpeed(true))
    }
    expect(walk.x).toBeCloseTo(PLAYER_MAX_SPEED, 4)
    expect(run.x).toBeCloseTo(PLAYER_RUN_SPEED, 4)
    expect(run.x).toBeGreaterThan(walk.x)
  })

  it("picks facing from the dominant axis", () => {
    expect(facingFromVector(0, 1, "left")).toBe("down")
    expect(facingFromVector(-1, 0, "down")).toBe("left")
    expect(facingFromVector(0, 0, "up")).toBe("up")
  })

  it("steps position from velocity", () => {
    expect(stepPosition({ x: 10, y: 10 }, { x: 30, y: 0 }, 0.5)).toEqual({ x: 25, y: 10 })
    expect(pathSteerVector({ x: 0, y: 0 }, { x: 10, y: 0 }).x).toBeCloseTo(1, 5)
  })

  it("uses four walk-v2 frames per direction and reports the idle gap", () => {
    expect(PLAYER_WALK_SHEET.framesPerDirection).toBe(4)
    expect(walkFramesForDirection("down")).toEqual([0, 1, 2, 3])
    expect(walkFramesForDirection("up")).toEqual([12, 13, 14, 15])
    expect(PLAYER_IDLE_FRAME_GAP.presentPerDirection).toBe(1)
    expect(PLAYER_IDLE_FRAME_GAP.missingTotal).toBe(12)
  })
})
