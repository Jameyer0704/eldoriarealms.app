import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  ABOVE_LAYER_DEPTH,
  YSORT_TILE_LAYERS,
  playerDrawsBehindOccluder,
  tileFeetDepth,
} from "@/lib/world2d/player/depth"
import { visualBandForLayer } from "@/lib/world2d/player/map-contract"

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d y-sort depth", () => {
  it("puts a player north of a building or prop behind that tile", () => {
    const buildingFeet = tileFeetDepth(12)
    const playerNorth = 12 * 32 + 8
    const playerSouth = 13 * 32 + 16
    expect(playerDrawsBehindOccluder(playerNorth, buildingFeet)).toBe(true)
    expect(playerDrawsBehindOccluder(playerSouth, buildingFeet)).toBe(false)
    expect(tileFeetDepth(12)).toBeGreaterThan(playerNorth)
    expect(tileFeetDepth(12)).toBeLessThan(playerSouth)
  })

  it("keeps the above layer over the player and y-sorts buildings and props", () => {
    expect(YSORT_TILE_LAYERS).toEqual(["buildings", "props"])
    expect(visualBandForLayer("above")).toBe("above")
    expect(ABOVE_LAYER_DEPTH).toBeGreaterThan(54 * 32)
    expect(host).toContain("YSORT_TILE_LAYERS")
    expect(host).toContain("tileFeetDepth")
    expect(host).toContain("ABOVE_LAYER_DEPTH")
    expect(host).toMatch(/band === "above"/)
  })
})
