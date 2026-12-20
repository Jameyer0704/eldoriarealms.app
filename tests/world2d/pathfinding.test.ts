import { describe, expect, it } from "vitest"
import { collisionGridFromLayerData } from "@/lib/world2d/player/collision"
import { findPath, nearestWalkableTile } from "@/lib/world2d/pathfinding"

function openRoom(): ReturnType<typeof collisionGridFromLayerData> {
  const cols = 8
  const rows = 6
  const data = Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    if (row === 0 || col === 0 || row === rows - 1 || col === cols - 1) return 1
    return 0
  })
  return collisionGridFromLayerData(data, cols, rows)
}

describe("world2d pathfinding A*", () => {
  it("finds a path across open tiles", () => {
    const grid = openRoom()
    const path = findPath(grid, { col: 1, row: 1 }, { col: 6, row: 4 })
    expect(path[0]).toEqual({ col: 1, row: 1 })
    expect(path.at(-1)).toEqual({ col: 6, row: 4 })
    expect(path.length).toBeGreaterThan(2)
  })

  it("routes around a wall instead of walking through it", () => {
    const grid = openRoom()
    for (let row = 1; row <= 3; row++) grid.walkable[row]![3] = false
    const path = findPath(grid, { col: 1, row: 2 }, { col: 6, row: 2 })
    expect(path.length).toBeGreaterThan(0)
    expect(path.some((step) => step.col === 3 && step.row <= 3)).toBe(false)
    expect(path.at(-1)).toEqual({ col: 6, row: 2 })
  })

  it("returns empty when the goal is blocked", () => {
    const grid = openRoom()
    expect(findPath(grid, { col: 1, row: 1 }, { col: 0, row: 0 })).toEqual([])
  })

  it("snaps a blocked tap to the nearest walkable tile", () => {
    const grid = openRoom()
    expect(nearestWalkableTile(grid, { col: 0, row: 0 })).toEqual({ col: 1, row: 1 })
  })
})
