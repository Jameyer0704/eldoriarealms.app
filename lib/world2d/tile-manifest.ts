import manifest from "@/public/world/manifest.json"
import { worldRegionMapUrl } from "@/lib/world2d/regions/registry"

export type WorldTilesetManifest = {
  pack: string
  tilesets: Record<string, string>
}

export type WorldManifest = {
  schema: number
  tileSizeLogical: number
  tileSizeArt: number
  tilesetPack: string
  tilesets: Record<string, string>
  sprites: { player: string; npc: string }
  regions: Record<string, string>
  maps: Record<string, string>
  objects?: Record<string, string>
}

const m = manifest as WorldManifest

export function getWorldManifest(): WorldManifest {
  return m
}

export function tilesetUrl(name: keyof WorldManifest["tilesets"] | string): string {
  const path = m.tilesets[name]
  if (!path) throw new Error(`world_tileset_missing:${name}`)
  return path
}

/** PNG sibling of a manifest `.tsj` path (swap water.tsj only in manifest for v1.2). */
export function tilesetImageUrl(tsjPath: string): string {
  return tsjPath.replace(/\.tsj$/i, ".png")
}

export function manifestTilesetEntries(): Array<{ name: string; tsj: string; image: string }> {
  return Object.entries(m.tilesets).map(([name, tsj]) => ({
    name,
    tsj,
    image: tilesetImageUrl(tsj),
  }))
}

/** Contract tile layers, in draw order. Collision is authored but not rendered. */
export const WORLD2D_MAP_TILE_LAYERS = ["ground", "decor", "collision", "above"] as const

export const WORLD2D_MAP_OBJECT_LAYER = "objects" as const

/** Layers the current scene host still asks for by name. Kept so that host keeps compiling. */
export const WORLD2D_OVERLAY_LAYERS = [
  "decals",
  "shadows_and_decals",
  "props",
  "roof_and_light_overlays",
] as const

export function regionMapUrl(regionId: string): string | undefined {
  // Shipped slice maps stay first so the current host keeps loading Rivervale/Harbor.
  // New regions (Whisperwood, and later Harbor/Saltcrypt copies) resolve from the WORLD registry.
  return m.maps[regionId] ?? worldRegionMapUrl(regionId)
}