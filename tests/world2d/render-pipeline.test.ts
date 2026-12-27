import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it, beforeEach } from "vitest"
import { ART_SPRITE_SCALE, ART_TILE_PX, WALK_FRAME_HEIGHT, WALK_FRAME_WIDTH } from "@/lib/world2d/constants"
import { cameraZoomForViewport, followCameraWithDeadzone } from "@/lib/world2d/camera"
import {
  buildDefaultWorld2dAssetManifest,
  characterDisplaySize,
  compareYSortDepth,
  contractLayersIncludeDecorAndAbove,
  createWorld2dBootGuard,
  extrudedTilesetLayout,
  getRegisteredAssets,
  layerDepthForBand,
  normalizeWorld2dTimeOfDay,
  registerAssets,
  resetRegisteredAssetsForTests,
  shouldAcceptWorld2dBoot,
  spritesheetFrameCount,
  textureLooksUnsliced,
  tilesetSliceSize,
  tintForTimeOfDay,
  visiblePaintLayers,
  world2dBackingStoreSize,
  world2dCameraZoomForDpr,
  world2dRenderDpr,
  ySortDepth,
} from "@/lib/world2d/render"
import { readMapContract, type TiledMapJson } from "@/lib/world2d/player/map-contract"

const host = readFileSync(path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"), "utf8")

function loadMap(file: string): TiledMapJson {
  return JSON.parse(readFileSync(path.join(process.cwd(), "public/world/maps", file), "utf8")) as TiledMapJson
}

describe("world2d render manifest", () => {
  beforeEach(() => {
    resetRegisteredAssetsForTests()
  })

  it("lists Rivervale map, 64px tilesets, and sliced character sheets", () => {
    const map = loadMap("rivervale.tmj")
    const assets = buildDefaultWorld2dAssetManifest({ regionId: "rivervale", mapJson: map })
    expect(assets.find((entry) => entry.key === "region-map")?.url).toBe("/world/maps/rivervale.tmj")
    expect(assets.find((entry) => entry.key === "terrain")).toMatchObject({
      kind: "image",
      filter: "linear",
      url: "/world/tilesets/v1.4/rivervale-harbor/terrain.png",
    })
    expect(assets.find((entry) => entry.key === "player-walk-v2")).toMatchObject({
      kind: "spritesheet",
      frameWidth: WALK_FRAME_WIDTH,
      frameHeight: WALK_FRAME_HEIGHT,
      filter: "nearest",
    })
    expect(assets.some((entry) => entry.key === "decor")).toBe(false)
    expect(map.layers.map((layer) => layer.name)).toEqual(
      expect.arrayContaining(["ground", "decor", "above", "collision"]),
    )
  })

  it("lets other streams register extra assets without dropping defaults", () => {
    registerAssets([{ key: "codex-item-icon", url: "/world/sprites/npc-marker.png", kind: "image", filter: "nearest" }])
    expect(getRegisteredAssets()).toHaveLength(1)
    const assets = buildDefaultWorld2dAssetManifest({ regionId: "rivervale", mapJson: loadMap("rivervale.tmj") })
    expect(assets.some((entry) => entry.key === "codex-item-icon")).toBe(true)
    expect(assets.some((entry) => entry.key === "region-map")).toBe(true)
  })
})

describe("world2d tileset slice and contract layers", () => {
  it("defaults missing Tiled slice fields to 64×64 instead of Phaser 32px", () => {
    expect(tilesetSliceSize({})).toEqual({
      tileWidth: ART_TILE_PX,
      tileHeight: ART_TILE_PX,
      tileMargin: 0,
      tileSpacing: 0,
    })
    expect(tilesetSliceSize({ tileWidth: 64, tileHeight: 64, tileMargin: 0, tileSpacing: 0 }).tileWidth).toBe(64)
  })

  it("keeps Rivervale decor and above in the paint list", () => {
    const contract = readMapContract(loadMap("rivervale.tmj"))
    const names = contract.visualLayers.map((layer) => layer.name)
    expect(contractLayersIncludeDecorAndAbove(names)).toBe(true)
    expect(visiblePaintLayers(contract.visualLayers).map((layer) => layer.name)).toEqual(
      expect.arrayContaining(["ground", "decor", "above"]),
    )
    expect(layerDepthForBand("ground")).toBeLessThan(layerDepthForBand("detail"))
    expect(layerDepthForBand("overhead")).toBeGreaterThan(ySortDepth(54 * 32))
  })

  it("asks the host to slice tilesets at the Tiled size and paint decor plus above", () => {
    expect(host).toContain("tilesetSliceSize")
    expect(host).toContain("map.addTilesetImage")
    expect(host).toContain("deps.mapContract.visualLayers")
    expect(host).toContain('layerInfo.band === "decor"')
    expect(host).toContain('layerInfo.band === "above"')
    expect(host).not.toContain("map.addTilesetImage(ts.name, ts.name))")
  })
})

describe("world2d sprite scale and sheet slicing", () => {
  it("treats a 256×384 walk sheet as 16 frames of 64×96", () => {
    expect(spritesheetFrameCount(256, 384)).toBe(16)
    expect(textureLooksUnsliced({ width: 256, height: 384 })).toBe(true)
    expect(textureLooksUnsliced({ width: 64, height: 96 })).toBe(false)
    expect(characterDisplaySize()).toEqual({
      width: WALK_FRAME_WIDTH * ART_SPRITE_SCALE,
      height: WALK_FRAME_HEIGHT * ART_SPRITE_SCALE,
    })
  })
})

describe("world2d depth and camera math", () => {
  it("y-sorts actors by feet Y and keeps overhead above them", () => {
    expect(ySortDepth(120)).toBe(120)
    expect(compareYSortDepth(80, 120)).toBeLessThan(0)
    expect(layerDepthForBand("above")).toBeGreaterThan(ySortDepth(2000))
  })

  it("backs the canvas at capped DPR and keeps tile CSS size stable", () => {
    expect(world2dRenderDpr(390, 2)).toBe(1.5)
    expect(world2dRenderDpr(1440, 2)).toBe(1.5)
    expect(world2dBackingStoreSize(390, 844, 1.5)).toEqual({ width: 585, height: 1266 })
    const base = cameraZoomForViewport(390)
    expect(world2dCameraZoomForDpr(base, 1.5)).toBeCloseTo(base * 1.5, 5)
    const viewCss = 390
    const dpr = 1.5
    const camWidth = viewCss * dpr
    const zoom = world2dCameraZoomForDpr(base, dpr)
    expect(camWidth / zoom).toBeCloseTo(viewCss / base, 5)
  })

  it("lerps the follow camera and stays inside Rivervale bounds", () => {
    const next = followCameraWithDeadzone({
      scrollX: 0,
      scrollY: 0,
      targetX: 1600,
      targetY: 900,
      viewCssWidth: 390,
      viewCssHeight: 844,
      mapWidth: 96 * 32,
      mapHeight: 54 * 32,
      zoom: 1,
      lerp: 1,
    })
    expect(next.scrollX).toBeGreaterThan(0)
    expect(next.scrollY).toBeGreaterThanOrEqual(0)
    expect(next.scrollX).toBeLessThanOrEqual(96 * 32 - 390)
  })
})

describe("world2d lighting, extrusion, and boot guard", () => {
  it("returns a visible night tint and a clear afternoon tint", () => {
    expect(normalizeWorld2dTimeOfDay("midnight")).toBe("night")
    expect(tintForTimeOfDay("night").alpha).toBeGreaterThan(0.4)
    expect(tintForTimeOfDay("night").alpha).toBeLessThan(0.55)
    expect(tintForTimeOfDay("afternoon").alpha).toBe(0)
    expect(tintForTimeOfDay("dusk").color).toBe(0xc46a62)
  })

  it("extrudes packed 64px tiles so linear sampling cannot bleed neighbors", () => {
    const layout = extrudedTilesetLayout(64, 64, 8, 5)
    expect(layout.margin).toBe(1)
    expect(layout.spacing).toBe(2)
    expect(layout.imageWidth).toBe(1 * 2 + 8 * 64 + 7 * 2)
  })

  it("rejects a stale StrictMode boot after teardown", () => {
    const guard = createWorld2dBootGuard()
    const first = guard.next()
    expect(shouldAcceptWorld2dBoot({ destroyed: false, bootId: first, guard })).toBe(true)
    guard.invalidate()
    expect(shouldAcceptWorld2dBoot({ destroyed: false, bootId: first, guard })).toBe(false)
    const second = guard.next()
    expect(shouldAcceptWorld2dBoot({ destroyed: true, bootId: second, guard })).toBe(false)
  })
})
