import { describe, expect, it } from "vitest"
import {
  bodyHitsBlocked,
  clampFeetMove,
  collisionGridFromLayerData,
  feetTile,
  mergeBlockedRects,
  resolveMoveAgainstGrid,
} from "@/lib/world2d/player/collision"
import { fallbackCollisionFromLegacyLayers, readMapContract } from "@/lib/world2d/player/map-contract"

describe("world2d player collision", () => {
  const layer = [
    1, 1, 1, 1,
    1, 0, 0, 1,
    1, 0, 0, 1,
    1, 1, 1, 1,
  ]

  it("treats any non-zero collision gid as blocked", () => {
    const grid = collisionGridFromLayerData(layer, 4, 4)
    expect(grid.walkable[1]![1]).toBe(true)
    expect(grid.walkable[0]![0]).toBe(false)
    expect(grid.walkable[1]![3]).toBe(false)
  })

  it("stops the player body at walls", () => {
    const grid = collisionGridFromLayerData(layer, 4, 4)
    const start = { x: 48, y: 56 }
    expect(bodyHitsBlocked(grid, start.x, start.y)).toBe(false)
    const hitWall = resolveMoveAgainstGrid(grid, start, { x: 80, y: 0 }, 0.5)
    expect(hitWall.blockedX).toBe(true)
    expect(hitWall.x).toBe(start.x)
    const walk = resolveMoveAgainstGrid(grid, start, { x: 10, y: 0 }, 0.2)
    expect(walk.blockedX).toBe(false)
    expect(walk.x).toBeGreaterThan(start.x)
  })

  it("refuses a WASD step onto a blocked neighbor and slides on the open axis", () => {
    const grid = collisionGridFromLayerData(layer, 4, 4)
    const start = { x: 48, y: 56 }
    expect(feetTile(start.x, start.y)).toEqual({ col: 1, row: 1 })
    const intoWall = clampFeetMove(grid, start, { x: 112, y: 56 })
    expect(intoWall.blockedX).toBe(true)
    expect(intoWall.x).toBe(start.x)
    expect(feetTile(intoWall.x, intoWall.y)).toEqual({ col: 1, row: 1 })
    const slide = clampFeetMove(grid, start, { x: 112, y: 70 })
    expect(slide.blockedX).toBe(true)
    expect(slide.x).toBe(start.x)
    expect(slide.y).toBe(70)
    expect(feetTile(slide.x, slide.y)).toEqual({ col: 1, row: 2 })
  })

  it("merges blocked tiles into arcade rectangles", () => {
    const grid = collisionGridFromLayerData(layer, 4, 4)
    const rects = mergeBlockedRects(grid, 32)
    expect(rects.length).toBeGreaterThan(0)
    expect(rects.length).toBeLessThan(12)
    const covered = rects.reduce((sum, r) => sum + (r.width / 32) * (r.height / 32), 0)
    expect(covered).toBe(12)
  })

  it("reads contract layers when present and falls back for legacy maps", () => {
    const contract = readMapContract({
      width: 2,
      height: 2,
      tilewidth: 32,
      tileheight: 32,
      tilesets: [],
      layers: [
        { name: "ground", type: "tilelayer", width: 2, height: 2, data: [1, 1, 1, 1] },
        { name: "decor", type: "tilelayer", width: 2, height: 2, data: [0, 0, 0, 0] },
        { name: "collision", type: "tilelayer", width: 2, height: 2, data: [0, 7, 0, 0] },
        { name: "above", type: "tilelayer", width: 2, height: 2, data: [0, 0, 0, 3] },
        {
          name: "objects",
          type: "objectgroup",
          objects: [
            {
              type: "door",
              x: 0,
              y: 0,
              width: 32,
              height: 32,
              properties: [
                { name: "target_map", value: "rivervale" },
                { name: "target_spawn", value: "from:loc-harbor-docks" },
              ],
            },
          ],
        },
      ],
    })
    expect(contract.hasContractCollision).toBe(true)
    expect(contract.collision?.walkable[0]![1]).toBe(false)
    expect(contract.visualLayers.map((l) => l.name)).toEqual(["ground", "decor", "above"])
    expect(contract.objects.doors).toHaveLength(1)

    const legacy = fallbackCollisionFromLegacyLayers({
      width: 2,
      height: 1,
      tilewidth: 64,
      tileheight: 64,
      tilesets: [],
      layers: [
        { name: "water_and_edges", type: "tilelayer", width: 2, height: 1, data: [0, 41] },
        { name: "buildings", type: "tilelayer", width: 2, height: 1, data: [61, 0] },
      ],
    })
    expect(legacy.walkable[0]).toEqual([false, false])
  })
})
