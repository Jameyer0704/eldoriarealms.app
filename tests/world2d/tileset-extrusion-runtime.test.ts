import { describe, expect, it } from "vitest"
import { tilesetSliceSize } from "@/lib/world2d/render/tilemap"
import { ensureExtrudedTilesetTexture } from "@/lib/world2d/render/extrusion"

describe("runtime tileset extrusion slice", () => {
  it("keeps the authored slice when no browser game texture is available", () => {
    expect(tilesetSliceSize({ tileWidth: 64, tileHeight: 64 })).toEqual({
      tileWidth: 64,
      tileHeight: 64,
      tileMargin: 0,
      tileSpacing: 0,
    })
    expect(tilesetSliceSize({})).toMatchObject({ tileWidth: 64, tileHeight: 64 })
  })

  it("keeps authored margin and spacing from the map", () => {
    expect(tilesetSliceSize({ tileWidth: 32, tileHeight: 32, tileMargin: 2, tileSpacing: 4 })).toEqual({
      tileWidth: 32,
      tileHeight: 32,
      tileMargin: 2,
      tileSpacing: 4,
    })
  })

  it("does not extrude without a texture manager or for padded sheets", () => {
    expect(ensureExtrudedTilesetTexture({ name: "water", tileWidth: 64, tileHeight: 64 }, null)).toBeNull()
    const manager = { exists: () => true, get: () => ({}) }
    expect(ensureExtrudedTilesetTexture({ name: "water", tileMargin: 1 }, manager as never)).toBeNull()
    expect(ensureExtrudedTilesetTexture({ tileWidth: 64 }, manager as never)).toBeNull()
  })
})
