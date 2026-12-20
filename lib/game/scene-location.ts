import { WORLD_LOCATIONS } from "@/lib/types"
import { canonicalSpeakerName } from "@/lib/game/speaker-guard"
import { npcDefinitionByName } from "@/lib/world/npc-cast"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"

export function slugifyRegion(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
}

export function regionSlugFromLocation(location: string | null | undefined): string {
  const raw = (location ?? "Rivervale").trim()
  const match = WORLD_LOCATIONS.find((l) => l.name.toLowerCase() === raw.toLowerCase())
  return match?.id ?? slugifyRegion(raw)
}

/**
 * Art key for the scene header. Prefers a matching world location, then a region,
 * then any location/region whose name appears in the text, and falls back to the
 * starting village (Rivervale) so the header is never an empty placeholder.
 */
export function sceneArtKeyFromLocation(location: string | null | undefined): string {
  const raw = (location ?? "").trim().toLowerCase()
  if (!raw) return "location.rivervale"
  const exact = WORLD_LOCATIONS.find((l) => l.name.toLowerCase() === raw || l.id === raw)
  if (exact) return `location.${exact.id}`
  const region = ELDORIA_REGIONS.find((r) => r.name.toLowerCase() === raw || r.id === raw)
  if (region) return `region.${region.id}`
  const partial = WORLD_LOCATIONS.find((l) => raw.includes(l.name.toLowerCase()) || l.name.toLowerCase().includes(raw))
  if (partial) return `location.${partial.id}`
  const partialRegion = ELDORIA_REGIONS.find((r) => raw.includes(r.name.toLowerCase()))
  if (partialRegion) return `region.${partialRegion.id}`
  return "location.rivervale"
}

const SPEECH_VERB =
  "says|said|asks|asked|whispers|whispered|murmurs|murmured|replies|replied|shouts|shouted|calls|called"

export function detectSpeakingNpcName(narration: string): string | null {
  const lines = narration.split("\n")
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i] ?? ""
    const m = line.match(/\*\*([^*]+)\*\*\s*(?:said|asked|murmured|whispered|called|shouted)?\s*[:,]?\s*"/i)
    if (m?.[1]) {
      const name = canonicalSpeakerName(m[1])
      if (name) return name
    }
    const m2 = line.match(/^"[^"]+"\s*[,—-]\s*\*\*([^*]+)\*\*/i)
    if (m2?.[1]) {
      const name = canonicalSpeakerName(m2[1])
      if (name) return name
    }
    const labeled = line.match(/^([A-Za-z][A-Za-z\s.'-]{0,40}?):\s*"/)
    if (labeled?.[1]) {
      const name = canonicalSpeakerName(labeled[1])
      if (name) return name
    }
    const tagged = line.match(
      new RegExp(`"[^"]*,"\\s*([A-Za-z][A-Za-z\\s.'-]{0,40}?)\\s+(?:${SPEECH_VERB})\\b`, "i"),
    )
    if (tagged?.[1]) {
      const name = canonicalSpeakerName(tagged[1])
      if (name) return name
    }
  }
  const any = narration.match(/\*\*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\*\*/)
  return canonicalSpeakerName(any?.[1])
}

export function npcAssetKeyFromName(name: string): string | null {
  const def = npcDefinitionByName(name)
  return def ? `char.${def.id}.portrait` : null
}

const CATALOG_LOCATION_NAMES = [...WORLD_LOCATIONS.map((l) => l.name), ...ELDORIA_REGIONS.map((r) => r.name)].sort(
  (a, b) => b.length - a.length,
)

export function locationNamesInText(text: string): string[] {
  const raw = text.trim()
  if (!raw) return []
  const hay = raw.toLowerCase()
  const found: string[] = []
  const seen = new Set<string>()
  for (const name of CATALOG_LOCATION_NAMES) {
    if (!hay.includes(name.toLowerCase())) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    found.push(name)
  }
  return found
}