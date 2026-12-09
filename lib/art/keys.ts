const KEY_RE = /^[a-z0-9][a-z0-9._-]{0,96}$/

export type ArtAssetKey =
  | "landing.hero"
  | `archetype.${string}`
  | `region.${string}`
  | `npc.${string}`

export function parseArtAssetKey(raw: string): ArtAssetKey | null {
  const key = decodeURIComponent(raw.trim().toLowerCase())
  if (!KEY_RE.test(key)) return null
  if (key === "landing.hero") return key
  if (key.startsWith("archetype.") || key.startsWith("region.") || key.startsWith("npc.")) {
    return key as ArtAssetKey
  }
  return null
}