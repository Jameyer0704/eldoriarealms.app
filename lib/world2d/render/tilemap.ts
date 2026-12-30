import { ART_TILE_PX } from "@/lib/world2d/constants"
import { layerDepthForBand, type World2dLayerBand } from "@/lib/world2d/render/depth"
import { ensureExtrudedTilesetTexture, type ExtrudeTilesetLike } from "@/lib/world2d/render/extrusion"

export type World2dPaintLayer = {
  name: string
  band: "ground" | "decor" | "above"
}

export type TilesetSliceSource = {
  tileWidth?: number
  tileHeight?: number
  tileMargin?: number
  tileSpacing?: number
}

/** Contract maps author 64×64 cells. Missing Tiled fields must not fall back to Phaser's 32px default. */
export function tilesetSliceSize(tileset: TilesetSliceSource): {
  tileWidth: number
  tileHeight: number
  tileMargin: number
  tileSpacing: number
} {
  const base = {
    tileWidth: tileset.tileWidth && tileset.tileWidth > 0 ? tileset.tileWidth : ART_TILE_PX,
    tileHeight: tileset.tileHeight && tileset.tileHeight > 0 ? tileset.tileHeight : ART_TILE_PX,
    tileMargin: tileset.tileMargin ?? 0,
    tileSpacing: tileset.tileSpacing ?? 0,
  }
  // The Phaser host slices each tileset right before addTilesetImage. Extrude the
  // sheet now so linear filtering at render scales below 1.0 cannot bleed
  // neighbouring tiles across tile edges (water/dock seams).
  const extruded = ensureExtrudedTilesetTexture({ ...(tileset as ExtrudeTilesetLike), tileWidth: base.tileWidth, tileHeight: base.tileHeight, tileMargin: base.tileMargin, tileSpacing: base.tileSpacing })
  if (!extruded) return base
  return { ...base, tileMargin: extruded.tileMargin, tileSpacing: extruded.tileSpacing }
}

export function paintBandForLayer(band: World2dPaintLayer["band"]): World2dLayerBand {
  if (band === "ground") return "ground"
  if (band === "above") return "overhead"
  return "detail"
}

export function depthForPaintLayer(layer: World2dPaintLayer): number {
  return layerDepthForBand(paintBandForLayer(layer.band))
}

export function visiblePaintLayers(
  layers: World2dPaintLayer[],
  ySortNames: readonly string[] = [],
): World2dPaintLayer[] {
  const skip = new Set(ySortNames)
  return layers.filter((layer) => !skip.has(layer.name))
}

export function contractLayersIncludeDecorAndAbove(layerNames: readonly string[]): boolean {
  return layerNames.includes("decor") && layerNames.includes("above")
}
