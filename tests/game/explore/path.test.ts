import { describe, expect, it } from "vitest"

import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { cellCenterNorm, findWalkPath, snapToNearestWalkable } from "@/lib/game/explore/path"
import { isWalkableCell, normToWalkCell } from "@/lib/game/explore/schema"

describe("explore pathfinding", () => {
  const harbor = () => requireExploreSceneByLocationId("loc-harbor-docks")

  it("walks pier to under-pier (salt glass standAt) without crossing blocked cells", () => {
    const scene = harbor()
    const pier = scene.spawns.default
    const underPier = scene.hotspots.find((h) => h.id === "hs-salt-glass-bead")!.standAt
    const path = findWalkPath(scene.walkable, pier, underPier)
    expect(path.length).toBeGreaterThan(1)
    for (const pt of path) {
      const { row, col } = normToWalkCell(pt.x, pt.y)
      expect(isWalkableCell(scene.walkable, row, col)).toBe(true)
    }
    const last = path[path.length - 1]!
    expect(Math.hypot(last.x - underPier.x, last.y - underPier.y)).toBeLessThan(0.08)
  })

  it("snaps an off-graph tap to the nearest walkable cell", () => {
    const scene = harbor()
    const snapped = snapToNearestWalkable(scene.walkable, 0.02, 0.02)
    const { row, col } = normToWalkCell(snapped.x, snapped.y)
    expect(isWalkableCell(scene.walkable, row, col)).toBe(true)
    const cell = normToWalkCell(0.02, 0.02)
    expect(isWalkableCell(scene.walkable, cell.row, cell.col)).toBe(false)
  })

  it("returns a center norm for each grid cell", () => {
    const pt = cellCenterNorm(9, 16)
    expect(pt.x).toBeCloseTo((16 + 0.5) / 32)
    expect(pt.y).toBeCloseTo((9 + 0.5) / 18)
  })
})