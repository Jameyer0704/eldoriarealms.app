import { WALK_FRAME_HEIGHT, WALK_FRAME_WIDTH } from "@/lib/world2d/constants"
import {
  PLAYER_IDLE_TEXTURE,
  PLAYER_WALK_TEXTURE,
  getActivePlayerIdleSheet,
  PLAYER_WALK_V2_URL,
} from "@/lib/world2d/player/anims"
import { tilesetImageUrl, type TiledMapJson } from "@/lib/world2d/player/map-contract"
import {
  getSpritesV1Textures,
  NPC_MARKER_TEXTURE,
  spritesV1SheetUrl,
  WORLD_UI_ATLAS_JSON,
  WORLD_UI_ATLAS_KEY,
  WORLD_UI_ATLAS_PNG,
} from "@/lib/world2d/sprites-v1"
import {
  SLICE_MARKERS_ATLAS_JSON,
  SLICE_MARKERS_ATLAS_KEY,
  SLICE_MARKERS_ATLAS_PNG,
} from "@/lib/world2d/slice-markers"
import { getWorldManifest, regionMapUrl } from "@/lib/world2d/tile-manifest"

export type World2dAssetKind = "image" | "spritesheet" | "atlas" | "tilemapTiledJSON"

export type World2dAssetFilter = "linear" | "nearest"

export type World2dAssetEntry = {
  key: string
  url: string
  kind: World2dAssetKind
  frameWidth?: number
  frameHeight?: number
  atlasUrl?: string
  filter: World2dAssetFilter
}

export type World2dAssetManifest = {
  assets: World2dAssetEntry[]
}

let registeredAssets: World2dAssetEntry[] = []

function upsertAsset(list: World2dAssetEntry[], entry: World2dAssetEntry): void {
  const index = list.findIndex((item) => item.key === entry.key)
  if (index >= 0) list[index] = entry
  else list.push(entry)
}

/** Other streams add textures here. Duplicate keys replace the previous entry. */
export function registerAssets(
  manifest: World2dAssetManifest | World2dAssetEntry[],
): World2dAssetEntry[] {
  const incoming = Array.isArray(manifest) ? manifest : manifest.assets
  const next = [...registeredAssets]
  for (const entry of incoming) {
    if (!entry?.key || !entry.url) continue
    upsertAsset(next, entry)
  }
  registeredAssets = next
  return registeredAssets
}

export function getRegisteredAssets(): World2dAssetEntry[] {
  return registeredAssets
}

export function resetRegisteredAssetsForTests(): void {
  registeredAssets = []
}

export function buildDefaultWorld2dAssetManifest(args: {
  regionId: string
  mapJson?: TiledMapJson | null
}): World2dAssetEntry[] {
  const assets: World2dAssetEntry[] = []
  const mapUrl = regionMapUrl(args.regionId)
  if (mapUrl) {
    assets.push({
      key: "region-map",
      url: mapUrl,
      kind: "tilemapTiledJSON",
      filter: "linear",
    })
  }
  const tilesets = args.mapJson?.tilesets ?? []
  if (tilesets.length > 0) {
    for (const tileset of tilesets) {
      assets.push({
        key: tileset.name,
        url: tilesetImageUrl(tileset.image, tileset.name),
        kind: "image",
        filter: "linear",
      })
    }
  } else {
    const world = getWorldManifest()
    for (const [name, tsj] of Object.entries(world.tilesets)) {
      assets.push({
        key: name,
        url: tsj.replace(/\.tsj$/i, ".png"),
        kind: "image",
        filter: "linear",
      })
    }
  }

  const idle = getActivePlayerIdleSheet()
  assets.push({
    key: PLAYER_WALK_TEXTURE,
    url: PLAYER_WALK_V2_URL,
    kind: "spritesheet",
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
    filter: "nearest",
  })
  assets.push({
    key: PLAYER_IDLE_TEXTURE,
    url: idle.url,
    kind: "spritesheet",
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
    filter: "nearest",
  })

  for (const [character, tex] of Object.entries(getSpritesV1Textures())) {
    assets.push({
      key: `${character}-walk`,
      url: spritesV1SheetUrl(tex.walk.file),
      kind: "spritesheet",
      frameWidth: WALK_FRAME_WIDTH,
      frameHeight: WALK_FRAME_HEIGHT,
      filter: "nearest",
    })
    assets.push({
      key: `${character}-idle`,
      url: spritesV1SheetUrl(tex.idle.file),
      kind: "spritesheet",
      frameWidth: WALK_FRAME_WIDTH,
      frameHeight: WALK_FRAME_HEIGHT,
      filter: "nearest",
    })
  }

  const world = getWorldManifest()
  assets.push({
    key: NPC_MARKER_TEXTURE,
    url: world.sprites.npc,
    kind: "spritesheet",
    frameWidth: WALK_FRAME_WIDTH,
    frameHeight: WALK_FRAME_HEIGHT,
    filter: "nearest",
  })
  assets.push({
    key: WORLD_UI_ATLAS_KEY,
    url: WORLD_UI_ATLAS_PNG,
    atlasUrl: WORLD_UI_ATLAS_JSON,
    kind: "atlas",
    filter: "nearest",
  })
  assets.push({
    key: SLICE_MARKERS_ATLAS_KEY,
    url: SLICE_MARKERS_ATLAS_PNG,
    atlasUrl: SLICE_MARKERS_ATLAS_JSON,
    kind: "atlas",
    filter: "nearest",
  })
  assets.push({
    key: "world2d-door-entrance",
    url: "/world/sprites/slice-markers/door-entrance-day.png",
    kind: "image",
    filter: "nearest",
  })
  assets.push({
    key: "world2d-door-threshold",
    url: "/world/sprites/slice-markers/door-threshold-day.png",
    kind: "image",
    filter: "nearest",
  })

  for (const extra of registeredAssets) upsertAsset(assets, extra)
  return assets
}

export function queueWorld2dManifestLoads(
  load: {
    image: (key: string, url: string) => unknown
    spritesheet: (key: string, url: string, config: { frameWidth: number; frameHeight: number }) => unknown
    atlas: (key: string, textureUrl: string, atlasUrl: string) => unknown
    tilemapTiledJSON: (key: string, url: string) => unknown
  },
  assets: World2dAssetEntry[],
  exists: (key: string) => boolean = () => false,
): void {
  for (const asset of assets) {
    if (exists(asset.key)) continue
    if (asset.kind === "image") load.image(asset.key, asset.url)
    else if (asset.kind === "spritesheet") {
      load.spritesheet(asset.key, asset.url, {
        frameWidth: asset.frameWidth ?? WALK_FRAME_WIDTH,
        frameHeight: asset.frameHeight ?? WALK_FRAME_HEIGHT,
      })
    } else if (asset.kind === "atlas" && asset.atlasUrl) {
      load.atlas(asset.key, asset.url, asset.atlasUrl)
    } else if (asset.kind === "tilemapTiledJSON") {
      load.tilemapTiledJSON(asset.key, asset.url)
    }
  }
}
