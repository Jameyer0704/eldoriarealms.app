import manifest from "@/public/world/manifest.json"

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

export function regionMapUrl(regionId: string): string | undefined {
  return m.maps[regionId]
}