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
})
