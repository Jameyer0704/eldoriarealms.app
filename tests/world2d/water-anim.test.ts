import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import type { TiledMapJson } from "@/lib/world2d/player/map-contract"
import {
  animatedGidAt,
  collectAnimatedTileCells,
} from "@/lib/world2d/player/tile-anim"

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d Harbor water animation", () => {
  const map = JSON.parse(
    readFileSync(path.join(process.cwd(), "public/world/maps/harbor_estuary.tmj"), "utf8"),
  ) as TiledMapJson

  it("advances Harbor water across 1.6s", () => {
    const cells = collectAnimatedTileCells(map)
    const water = cells.find((cell) => cell.layerName === "ground" && cell.frames.length > 1)
    expect(water).toBeTruthy()
    expect(cells.length).toBeGreaterThan(1)
    const samples = [0, 380, 760, 1140, 1600].map((elapsed) => animatedGidAt(water!.frames, elapsed))
    expect(new Set(samples).size).toBeGreaterThan(1)
    expect(host).toContain("collectAnimatedTileCells")
    expect(host).toContain("animatedGidAt")
  })

  it("plays the 4-frame water animation stored in tiles-v1.4 water.tsj", () => {
    const waterTsj = JSON.parse(
      readFileSync(
        path.join(process.cwd(), "public/world/tilesets/v1.4/rivervale-harbor/water.tsj"),
        "utf8",
      ),
    ) as { tiles: Array<{ id: number; animation?: Array<{ tileid: number; duration: number }> }> }
    const deep = waterTsj.tiles.find((tile) => tile.id === 0)
    expect(deep?.animation).toEqual([
      { tileid: 0, duration: 380 },
      { tileid: 1, duration: 380 },
      { tileid: 2, duration: 380 },
      { tileid: 16, duration: 380 },
    ])
    const waterTileset = map.tilesets.find((tileset) => tileset.name === "water")
    expect(waterTileset?.tiles?.find((tile) => tile.id === 0)?.animation).toEqual(deep?.animation)
  })

  it("collects Harbor lantern and torch flame cells from tiles-v1.4 extras", () => {
    const extras = JSON.parse(
      readFileSync(
        path.join(process.cwd(), "public/world/tilesets/v1.4/rivervale-harbor/tiles-v1.4-extras.tsj"),
        "utf8",
      ),
    ) as { tiles: Array<{ id: number; animation?: unknown[] }> }
    expect(extras.tiles.find((tile) => tile.id === 0)?.animation).toHaveLength(4)
    expect(extras.tiles.find((tile) => tile.id === 4)?.animation).toHaveLength(4)

    const cells = collectAnimatedTileCells(map)
    const flames = cells.filter((cell) => cell.layerName === "above" && cell.frames.length === 4)
    expect(flames.length).toBeGreaterThan(0)
    const samples = [0, 180, 360, 540].map((elapsed) => animatedGidAt(flames[0]!.frames, elapsed))
    expect(new Set(samples).size).toBe(4)
  })

  it("loads curved shore tilesets from tiles-v1.5 and plays any Tiled animations they store", () => {
    for (const name of [
      "shore-v1.5-1",
      "shore-v1.5-2",
      "shore-v1.5-3",
      "shore-v1.5-4",
      "shore-v1.5-5",
    ]) {
      const tsj = JSON.parse(
        readFileSync(
          path.join(process.cwd(), `public/world/tilesets/v1.5/rivervale-harbor/${name}.tsj`),
          "utf8",
        ),
      ) as { tiles?: Array<{ animation?: unknown[] }> }
      const embedded = map.tilesets.find((tileset) => tileset.name === name)
      expect(embedded).toBeTruthy()
      const stored = (tsj.tiles ?? []).filter((tile) => tile.animation?.length)
      const embeddedAnims = (embedded?.tiles ?? []).filter((tile) => tile.animation?.length)
      expect(embeddedAnims).toHaveLength(stored.length)
    }
    expect(host).toContain("tickWaterAnimation")
  })
})

