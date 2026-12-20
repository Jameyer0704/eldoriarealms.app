/**
 * Canonical content ids are hyphenated (`loc-harbor-docks`, `hs-npc-ysra-venn`).
 * Runtime and legacy ids alias onto those forms.
 */
const LOCATION_ID_ALIASES: Record<string, string> = {
  loc_harbor_docks: "loc-harbor-docks",
  loc_lantern_lark: "loc-lantern-lark",
  loc_lantern_bridge: "loc-lantern-bridge",
  loc_tarnished_flagon: "loc-tarnished-flagon",
}

const HOTSPOT_ID_ALIASES: Record<string, string> = {
  "hs-ysra": "hs-npc-ysra-venn",
  "hs-orren": "hs-npc-orren-vale",
  hs_npc_ysra_venn: "hs-npc-ysra-venn",
  hs_npc_orren_vale: "hs-npc-orren-vale",
}

export function canonicalLocationId(locationId: string): string {
  const hyphenated = locationId.replaceAll("_", "-")
  return LOCATION_ID_ALIASES[locationId] ?? LOCATION_ID_ALIASES[hyphenated] ?? hyphenated
}

export function canonicalContentHotspotId(hotspotId: string): string {
  const hyphenated = hotspotId.replaceAll("_", "-")
  return HOTSPOT_ID_ALIASES[hotspotId] ?? HOTSPOT_ID_ALIASES[hyphenated] ?? hyphenated
}
