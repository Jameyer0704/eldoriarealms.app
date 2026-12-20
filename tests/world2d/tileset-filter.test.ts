import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { cameraZoomForViewport } from "@/lib/world2d/camera"
import { ART_SPRITE_SCALE, LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { layerScaleForTilewidth } from "@/lib/world2d/player/map-contract"

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d tileset filtering and contract layers", () => {
  it("uses LINEAR filtering on painterly tileset textures after load", () => {
    expect(host).toContain("FilterMode.LINEAR")
    expect(host).toContain("setFilter")
    expect(host).toContain("deps.mapJson.tilesets")
  })

  it("keeps the player walk and idle textures on nearest filtering", () => {
    expect(host).toContain("FilterMode.NEAREST")
    expect(host).toContain("PLAYER_IDLE_TEXTURE")
    expect(host).toContain("PLAYER_WALK_TEXTURE")
  })

  it("paints Harbor contract layers and hides collision for physics", () => {
    expect(host).toContain("deps.mapContract.visualLayers")
    expect(host).toContain('layerInfo.band === "ground"')
    expect(host).toContain('layerInfo.band === "decor"')
    expect(host).toContain('layerInfo.band === "above"')
    expect(host).toContain('map.getLayerIndex("collision")')
    expect(host).toContain("setVisible(false)")
    expect(host).toContain("setCollisionByExclusion")
    expect(host).not.toContain('baseLayers = ["ground", "water_and_edges", "buildings"]')
  })

  it("scales 64px art to the 32px logical grid once, then fits the camera to that grid", () => {
    expect(layerScaleForTilewidth(64)).toBe(ART_SPRITE_SCALE)
    expect(LOGICAL_TILE_PX).toBe(32)
    expect(cameraZoomForViewport(390)).toBeCloseTo(390 / 12 / LOGICAL_TILE_PX, 5)
    expect(host).toContain("layer.setScale(deps.mapContract.layerScale)")
    expect(host).not.toMatch(/setZoom\([^)]*ART_SPRITE_SCALE/)
    expect(host).not.toMatch(/layer\.setScale\([^)]*\)[\s\S]{0,80}layer\.setScale/)
  })
})
