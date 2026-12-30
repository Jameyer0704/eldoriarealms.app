/**
 * One alias map for world2d hotspot and NPC ids.
 * Shipped explore scenes use `hs-npc-*`; overlays and sidecar content use short ids.
 */
export const HOTSPOT_ID_ALIASES: Record<string, string> = {
  "hs-old-press": "hs-cask-tap",
  "hs-npc-ysra-venn": "hs-ysra",
  "hs-npc-orren-vale": "hs-orren",
}

const CANON_NPC_IDS = [
  "kael-thornmantle",
  "isyra-vale",
  "tomas-briar",
  "ysra-venn",
  "orren-vale",
  "miri-lark",
  "cael-maren",
  "mara",
  "corwin-tamsell",
  "nerissa-tide",
  "pell-ashby",
  "nyx-arden",
  "dame-ilsa-brennick",
  "gran-hesk",
  "prior-aldrin",
  "seraphine-dumont",
] as const

const NPC_SHORT_ALIASES: Record<string, string> = {
  kael: "kael-thornmantle",
  isyra: "isyra-vale",
  tomas: "tomas-briar",
  ysra: "ysra-venn",
  orren: "orren-vale",
  miri: "miri-lark",
  cael: "cael-maren",
  mara: "mara",
  corwin: "corwin-tamsell",
  nerissa: "nerissa-tide",
  pell: "pell-ashby",
  nyx: "nyx-arden",
  "dame-ilsa": "dame-ilsa-brennick",
  dame_ilsa: "dame-ilsa-brennick",
  gran: "gran-hesk",
  prior: "prior-aldrin",
  seraphine: "seraphine-dumont",
}

function buildNpcIdAliases(): Record<string, string> {
  const out: Record<string, string> = {
    "hs-ysra": "ysra-venn",
    "hs-orren": "orren-vale",
    ...NPC_SHORT_ALIASES,
  }
  for (const id of CANON_NPC_IDS) {
    out[id] = id
    out[id.replace(/-/g, "_")] = id
    out[`hs-npc-${id}`] = id
    out[`npc-${id}`] = id
  }
  return out
}

/** Canonical NPC ids used by map `npc` objects, sprites, and talk context. */
export const NPC_ID_ALIASES: Record<string, string> = buildNpcIdAliases()

const NPC_TO_HOTSPOT: Record<string, string> = {
  "ysra-venn": "hs-ysra",
  "orren-vale": "hs-orren",
}

const HOTSPOT_TO_LEGACY: Record<string, string> = {
  "hs-ysra": "hs-npc-ysra-venn",
  "hs-orren": "hs-npc-orren-vale",
  "hs-cask-tap": "hs-old-press",
}

function normalizeId(raw: string): string {
  return raw.trim().toLowerCase().replace(/_/g, "-")
}

/**
 * Canonical id for hotspot and NPC aliases.
 * Same swap-in shape as the travel stream's location-id helpers.
 */
export function toCanonical(id: string): string {
  const key = normalizeId(id)
  if (!key) return id
  if (key.startsWith("hs-") || HOTSPOT_ID_ALIASES[id] || HOTSPOT_ID_ALIASES[key]) {
    return canonicalHotspotId(id)
  }
  const npc = canonicalNpcId(id)
  if (NPC_ID_ALIASES[id] || NPC_ID_ALIASES[key] || key.startsWith("hs-npc-")) return npc
  return canonicalHotspotId(id) === id ? npc : canonicalHotspotId(id)
}

/** Shipped explore / overlay id for a canonical hotspot or NPC id. */
export function toLegacy(id: string): string {
  const canonHotspot = canonicalHotspotId(id)
  if (HOTSPOT_TO_LEGACY[canonHotspot]) return HOTSPOT_TO_LEGACY[canonHotspot]!
  if (canonHotspot.startsWith("hs-")) return canonHotspot
  const npc = canonicalNpcId(id)
  const hotspot = hotspotIdForCanonicalNpc(npc)
  return HOTSPOT_TO_LEGACY[hotspot] ?? hotspot
}

function npcAlias(key: string): string | undefined {
  return Object.hasOwn(NPC_ID_ALIASES, key) ? NPC_ID_ALIASES[key] : undefined
}

export function canonicalNpcId(npcId: string): string {
  const key = normalizeId(npcId)
  const direct = npcAlias(npcId)
  if (direct) return direct
  const normalized = npcAlias(key)
  if (normalized) return normalized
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
