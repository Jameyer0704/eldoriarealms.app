/**
 * One alias map for world2d hotspot and NPC ids.
 * Shipped explore scenes use `hs-npc-*`; overlays and sidecar content use short ids.
 */
export const HOTSPOT_ID_ALIASES: Record<string, string> = {
  "hs-old-press": "hs-cask-tap",
  "hs-npc-ysra-venn": "hs-ysra",
  "hs-npc-orren-vale": "hs-orren",
}

/** Canonical NPC ids used by map `npc` objects, sprites, and talk context. */
export const NPC_ID_ALIASES: Record<string, string> = {
  "ysra-venn": "ysra-venn",
  ysra_venn: "ysra-venn",
  "hs-ysra": "ysra-venn",
  "hs-npc-ysra-venn": "ysra-venn",
  "orren-vale": "orren-vale",
  orren_vale: "orren-vale",
  "hs-orren": "orren-vale",
  "hs-npc-orren-vale": "orren-vale",
  "nerissa-tide": "nerissa-tide",
  nerissa_tide: "nerissa-tide",
  "hs-npc-nerissa-tide": "nerissa-tide",
  "gran-hesk": "gran-hesk",
  gran_hesk: "gran-hesk",
  "hs-npc-gran-hesk": "gran-hesk",
  "prior-aldrin": "prior-aldrin",
  prior_aldrin: "prior-aldrin",
  "hs-npc-prior-aldrin": "prior-aldrin",
  "seraphine-dumont": "seraphine-dumont",
  seraphine_dumont: "seraphine-dumont",
  "hs-npc-seraphine-dumont": "seraphine-dumont",
}

const NPC_TO_HOTSPOT: Record<string, string> = {
  "ysra-venn": "hs-ysra",
  "orren-vale": "hs-orren",
}

function normalizeId(raw: string): string {
  return raw.trim().toLowerCase().replace(/_/g, "-")
}

export function canonicalNpcId(npcId: string): string {
  const key = normalizeId(npcId)
  if (NPC_ID_ALIASES[npcId]) return NPC_ID_ALIASES[npcId]!
  if (NPC_ID_ALIASES[key]) return NPC_ID_ALIASES[key]!
  if (key.startsWith("hs-npc-")) return key.slice("hs-npc-".length)
  return key || npcId
}

export function canonicalHotspotId(hotspotId: string): string {
  if (HOTSPOT_ID_ALIASES[hotspotId]) return HOTSPOT_ID_ALIASES[hotspotId]!
  const key = normalizeId(hotspotId)
  if (HOTSPOT_ID_ALIASES[key]) return HOTSPOT_ID_ALIASES[key]!
  const npc = canonicalNpcId(hotspotId)
  if (NPC_TO_HOTSPOT[npc] && (key === npc || key.startsWith("hs-"))) {
    return NPC_TO_HOTSPOT[npc]!
  }
  return hotspotId
}

export function hotspotIdForCanonicalNpc(npcId: string): string {
  const npc = canonicalNpcId(npcId)
  return NPC_TO_HOTSPOT[npc] ?? `hs-npc-${npc}`
}

export function hotspotIdsEquivalent(a: string, b: string): boolean {
  return canonicalHotspotId(a) === canonicalHotspotId(b)
}

export function npcIdsEquivalent(a: string, b: string): boolean {
  return canonicalNpcId(a) === canonicalNpcId(b)
}
