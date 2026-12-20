/**
 * Canonical location ids are hyphenated (`loc-lantern-lark`).
 * Underscore ids (`loc_lantern_lark`) are accepted as aliases.
 * Recap, header, and other streams should call `toCanonical`, `toLegacy`,
 * or `sameLocationId` instead of rewriting hyphens and underscores themselves.
 */

const LOC_PREFIX = /^loc[-_]/i

/** Content-batch road ids have no loc- prefix. Hyphenated form is canonical. */
const CONTENT_ROAD_IDS = new Set([
  "silvergale-road",
  "frosthold-road",
  "emberforge-road",
  "silkwood-road",
  "ashbound-road",
])

function contentRoadId(raw: string): string | undefined {
  const hyphenated = raw.trim().toLowerCase().replaceAll("_", "-")
  return CONTENT_ROAD_IDS.has(hyphenated) ? hyphenated : undefined
}

/** Content-pack hotspot ids. Runtime sidecar ids stay on `canonicalHotspotId`. */
const CONTENT_HOTSPOT_ID_ALIASES: Record<string, string> = {
  "hs-ysra": "hs-npc-ysra-venn",
  "hs-orren": "hs-npc-orren-vale",
  hs_npc_ysra_venn: "hs-npc-ysra-venn",
  hs_npc_orren_vale: "hs-npc-orren-vale",
}

/** Hyphenated id used by explore scenes and content packs. */
export function toCanonical(raw: string | null | undefined): string | undefined {
  return canonicalLocationId(raw)
}

/** Underscore id used by the location graph and saved world state. */
export function toLegacy(raw: string | null | undefined): string | undefined {
  return aliasLocationId(raw)
}

export function canonicalLocationId(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const road = contentRoadId(trimmed)
  if (road) return road
  if (!LOC_PREFIX.test(trimmed)) return undefined
  return trimmed.toLowerCase().replaceAll("_", "-")
}

export function aliasLocationId(raw: string | null | undefined): string | undefined {
  const canonical = canonicalLocationId(raw)
  return canonical ? canonical.replaceAll("-", "_") : undefined
}

export function sameLocationId(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = canonicalLocationId(a)
  const right = canonicalLocationId(b)
  return Boolean(left && right && left === right)
}

export function lookupByLocationId<T>(
  table: Record<string, T> | undefined,
  id: string | null | undefined,
): T | undefined {
  if (!table || !id) return undefined
  if (table[id] !== undefined) return table[id]
  const canonical = canonicalLocationId(id)
  if (canonical && table[canonical] !== undefined) return table[canonical]
  const alias = aliasLocationId(id)
  if (alias && table[alias] !== undefined) return table[alias]
  return undefined
}

/** Hyphenated content id used by authored location batches and World2D map objects. */
export function canonicalContentHotspotId(hotspotId: string): string {
  const hyphenated = hotspotId.replaceAll("_", "-")
  return CONTENT_HOTSPOT_ID_ALIASES[hotspotId] ?? CONTENT_HOTSPOT_ID_ALIASES[hyphenated] ?? hyphenated
}
