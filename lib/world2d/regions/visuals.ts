import type { WorldRegionId } from "@/lib/world2d/regions/types"

/** Engine-neutral art direction for each region. Hosts read this; maps stay Tiled JSON. */
export type WorldRegionVisual = {
  regionId: WorldRegionId
  tilesetPack: string
  mood: string
  rainBias: number
  fogBias: number
  lanternWarmth: number
}

export const WORLD_REGION_VISUALS: Record<WorldRegionId, WorldRegionVisual> = {
  rivervale: {
    regionId: "rivervale",
    tilesetPack: "v1.4/rivervale-harbor",
    mood: "river-town orchard",
    rainBias: 0.16,
    fogBias: 0.12,
    lanternWarmth: 0.72,
  },
  whisperwood: {
    regionId: "whisperwood",
    tilesetPack: "v1.4/rivervale-harbor",
    mood: "moonlit orchard wood",
    rainBias: 0.22,
    fogBias: 0.34,
    lanternWarmth: 0.64,
  },
  harbor_estuary: {
    regionId: "harbor_estuary",
    tilesetPack: "v1.4/rivervale-harbor",
    mood: "salt quay and lantern water",
    rainBias: 0.28,
    fogBias: 0.4,
    lanternWarmth: 0.7,
  },
  saltcrypt: {
    regionId: "saltcrypt",
    tilesetPack: "v1.4/rivervale-harbor",
    mood: "drowned stone ruin",
    rainBias: 0.08,
    fogBias: 0.18,
    lanternWarmth: 0.58,
  },
}

export function worldRegionVisual(regionId: string): WorldRegionVisual | null {
  if (regionId in WORLD_REGION_VISUALS) return WORLD_REGION_VISUALS[regionId as WorldRegionId]
  return null
}
