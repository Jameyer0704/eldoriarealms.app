import type { World2dAssetEntry } from "@/lib/world2d/render/manifest"

type FilterTexture = { setFilter?: (mode: number) => unknown }
type FilterManager = {
  exists: (key: string) => boolean
  get: (key: string) => FilterTexture
}

export const WORLD2D_FILTER_LINEAR = 0
export const WORLD2D_FILTER_NEAREST = 1

export function applyWorld2dTextureFilters(
  textures: FilterManager,
  assets: World2dAssetEntry[],
  modes: { linear: number; nearest: number } = {
    linear: WORLD2D_FILTER_LINEAR,
    nearest: WORLD2D_FILTER_NEAREST,
  },
): void {
  for (const asset of assets) {
    if (asset.kind === "tilemapTiledJSON") continue
    if (!textures.exists(asset.key)) continue
    const texture = textures.get(asset.key)
    texture.setFilter?.(asset.filter === "linear" ? modes.linear : modes.nearest)
  }
}
