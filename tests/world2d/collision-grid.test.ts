import { describe, expect, it } from "vitest"
import { collisionGridFromWalkable } from "@/lib/world2d/collision-grid"
import { findPath } from "@/lib/world2d/pathfind"
import { isWalkableTile, stampWalkableOntoRegion, emptyRegionCollision } from "@/lib/world2d/collision-grid"

const sample = [
  "################################",
  "################################",
  "###..........................###",
  "##............................##",
  "##............................##",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "#..............................#",
  "##............................##",
  "##............................##",
  "###..........................###",
  "####........................####",
  "################################",
  "################################",
  "################################",
  "################################",
]

describe("world2d collision-grid", () => {
  it("parses walkable ascii", () => {
    const grid = collisionGridFromWalkable(sample)
    expect(isWalkableTile(grid, 16, 8)).toBe(true)
    expect(isWalkableTile(grid, 0, 0)).toBe(false)
  })

  it("pathfinds across walkable cells", () => {
    const grid = collisionGridFromWalkable(sample)
    const path = findPath(grid, { col: 16, row: 8 }, { col: 20, row: 8 })
    expect(path.length).toBeGreaterThan(1)
  })

  it("stamps chunk into region grid", () => {
    const region = emptyRegionCollision()
    const merged = stampWalkableOntoRegion(region, sample, 1, 1)
    expect(isWalkableTile(merged, 32 + 16, 18 + 8)).toBe(true)
    expect(isWalkableTile(merged, 0, 0)).toBe(false)
  })
})