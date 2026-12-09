import { isValidArtKey } from "@/lib/art/manifest"

export type ArtAssetKey = string

export function parseArtAssetKey(raw: string): ArtAssetKey | null {
  const key = decodeURIComponent(raw.trim().toLowerCase())
  if (!isValidArtKey(key)) return null
  return key
}