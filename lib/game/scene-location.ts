import { WORLD_LOCATIONS } from "@/lib/types"
import { npcDefinitionByName } from "@/lib/world/npc-cast"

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

export function detectSpeakingNpcName(narration: string): string | null {
  const lines = narration.split("\n")
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]
    const m = line.match(/\*\*([^*]+)\*\*\s*(?:said|asked|murmured|whispered|called|shouted)?\s*[:,]?\s*"/i)
    if (m?.[1]) return m[1].trim()
    const m2 = line.match(/^"[^"]+"\s*[,—-]\s*\*\*([^*]+)\*\*/i)
    if (m2?.[1]) return m2[1].trim()
  }
  const any = narration.match(/\*\*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\*\*/)
  return any?.[1]?.trim() ?? null
}

export function npcAssetKeyFromName(name: string): string | null {
  const def = npcDefinitionByName(name)
  return def ? `char.${def.id}.portrait` : null
}