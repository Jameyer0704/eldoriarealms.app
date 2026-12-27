import type { AmbientTimeOfDay } from "@/lib/world2d/ambient/overlays"

export type WorldWildlifeKind = "songbird" | "moth" | "gull" | "bat" | "fox"

export type WorldWildlifeActor = {
  id: string
  kind: WorldWildlifeKind
  tileX: number
  tileY: number
}

const DAY_KINDS: Record<string, WorldWildlifeKind[]> = {
  rivervale: ["songbird", "fox"],
  whisperwood: ["songbird", "fox", "moth"],
  harbor_estuary: ["gull", "songbird"],
  saltcrypt: ["bat"],
}

const NIGHT_KINDS: Record<string, WorldWildlifeKind[]> = {
  rivervale: ["moth", "fox"],
  whisperwood: ["moth", "bat", "fox"],
  harbor_estuary: ["gull", "moth"],
  saltcrypt: ["bat"],
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** Ambient wildlife placements. Hosts may draw these; the rules stay engine-agnostic. */
export function wildlifeFor(
  regionId: string,
  timeOfDay: AmbientTimeOfDay,
  seed: number,
  walkable: Array<{ tileX: number; tileY: number }>,
  limit = 6,
): WorldWildlifeActor[] {
  if (walkable.length === 0) return []
  const night = timeOfDay === "night" || timeOfDay === "dusk"
  const kinds = (night ? NIGHT_KINDS : DAY_KINDS)[regionId] ?? ["songbird"]
  const rand = mulberry32(seed + (night ? 91 : 13))
  const count = Math.min(limit, Math.max(2, Math.floor(walkable.length / 180)))
  const actors: WorldWildlifeActor[] = []
  const used = new Set<string>()
  for (let i = 0; i < count; i++) {
    const spot = walkable[Math.floor(rand() * walkable.length)]!
    const key = `${spot.tileX},${spot.tileY}`
    if (used.has(key)) continue
    used.add(key)
    actors.push({
      id: `${regionId}-wild-${i}`,
      kind: kinds[Math.floor(rand() * kinds.length)]!,
      tileX: spot.tileX,
      tileY: spot.tileY,
    })
  }
  return actors
}
