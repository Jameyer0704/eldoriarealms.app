import { describe, expect, it } from "vitest"
import {
  clampFeetMove,
  collisionGridFromLayerData,
  feetStepBlocked,
  resolveMoveAgainstGrid,
  unstickFeet,
} from "@/lib/world2d/player/collision"
import { findPath } from "@/lib/world2d/pathfinding"
import { facingFromVector } from "@/lib/world2d/player/movement"

describe("world2d collision sliding and unstuck", () => {
  const corridor = collisionGridFromLayerData(
    [
      1, 1, 1, 1, 1,
      1, 0, 0, 0, 1,
      1, 1, 1, 1, 1,
    ],
    5,
    3,
  )

  it("slides along a wall instead of stopping dead on the open axis", () => {
    const start = { x: 48, y: 48 }
    const slide = clampFeetMove(corridor, start, { x: 80, y: 48 })
    expect(slide.y).toBe(48)
    expect(feetStepBlocked(corridor, slide.x, slide.y)).toBe(false)
  })

  it("rescues a player who starts inside a blocked tile", () => {
    const stuck = unstickFeet(corridor, 16, 16)
    expect(feetStepBlocked(corridor, stuck.x, stuck.y)).toBe(false)
    expect(stuck.y).toBeGreaterThan(32)
  })

  it("never leaves the body inside a wall after a diagonal step", () => {
    const start = { x: 48, y: 48 }
    const moved = resolveMoveAgainstGrid(corridor, start, { x: 90, y: 90 }, 0.4)
    expect(feetStepBlocked(corridor, moved.x, moved.y)).toBe(false)
  })

  it("maps 8-direction input onto 4-direction facing", () => {
    expect(facingFromVector(1, 1, "down")).toBe("down")
    expect(facingFromVector(-1, -0.2, "down")).toBe("left")
    expect(facingFromVector(0.2, -1, "left")).toBe("up")
  })

  it("keeps tap-to-move paths on walkable tiles", () => {
    const path = findPath(corridor, { col: 1, row: 1 }, { col: 3, row: 1 })
    expect(path.length).toBeGreaterThan(1)
    expect(path.every((step) => corridor.walkable[step.row]![step.col])).toBe(true)
  })
})
