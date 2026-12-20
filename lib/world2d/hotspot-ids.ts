/** Canon hotspot ids; legacy aliases keep working in-world. */
const HOTSPOT_ID_ALIASES: Record<string, string> = {
  "hs-old-press": "hs-cask-tap",
  /** Embedded location batches use npc-* ids; shipped explore sidecar uses hs-ysra / hs-orren. */
  "hs-npc-ysra-venn": "hs-ysra",
  "hs-npc-orren-vale": "hs-orren",
}

export function canonicalHotspotId(hotspotId: string): string {
  return HOTSPOT_ID_ALIASES[hotspotId] ?? hotspotId
}

export function hotspotIdsEquivalent(a: string, b: string): boolean {
  return canonicalHotspotId(a) === canonicalHotspotId(b)
}