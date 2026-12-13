/**
 * Compact Eldoria setting bible — injected into the DM system prompt.
 * Audience: romantasy readers; tone: candlelit intrigue, slow-burn desire, real stakes.
 */

export const ELDORIA_CENTRAL_MYSTERY = {
  title: "The Hollow Crown",
  hook:
    "The High Queen of Llerivalen wears a crown that drinks memory. Someone is unmaking the realm's past—erasing bloodlines, treaties, and names—while war drums answer from the Ashbound Marches.",
  arcs: [
    "Uncover who feeds the Hollow Crown and what they want when Eldoria forgets itself.",
    "Choose which faction earns your blade—and your heart—before the Marches march.",
  ],
} as const

export const ELDORIA_REGIONS = [
  {
    id: "rivervale",
    name: "Rivervale",
    mood: "Lantern-lit crossroads; merchants whisper, lovers meet on bridges, spies trade in cider cellars.",
  },
  {
    id: "llerivalen",
    name: "Llerivalen",
    mood: "Marble spires and masked balls; court favours cut deeper than swords.",
  },
  {
    id: "silvergale",
    name: "Silvergale",
    mood: "Moon-silver groves; ancient vows bind elf and mortal alike.",
  },
  {
    id: "frosthold",
    name: "Frosthold",
    mood: "Iron gates, wolf-oaths, and honour written in frostbite scars.",
  },
  {
    id: "emberforge",
    name: "Emberforge",
    mood: "Volcanic forges; passion runs hot as magma, grudges last centuries.",
  },
  {
    id: "silkwood",
    name: "Silkwood",
    mood: "Enchanted forest; paths shift for the worthy, and predators wear beautiful faces.",
  },
  {
    id: "ashbound_marches",
    name: "The Ashbound Marches",
    mood: "Border badlands; mercenary companies, burning villages, and desperate treaties.",
  },
] as const

export const ELDORIA_FACTIONS = [
  {
    id: "crown",
    name: "The Crown of Llerivalen",
    want: "Stability at any cost; control the narrative of history.",
  },
  {
    id: "silver_concord",
    name: "Silver Concord",
    want: "Restore elven memory-vaults before mortal kings rewrite the world.",
  },
  {
    id: "ember_pact",
    name: "Ember Pact",
    want: "Forge a weapon that can break the Hollow Crown—or steal it.",
  },
  {
    id: "ashbound_companies",
    name: "Ashbound Companies",
    want: "Profit from war; sell blades to whoever pays—and sometimes to both sides.",
  },
  {
    id: "veiled_circle",
    name: "The Veiled Circle",
    want: "Secret mages hunting the memory-thief; membership is invitation only.",
  },
] as const

export function regionIdForLocation(
  location: string,
): (typeof ELDORIA_REGIONS)[number]["id"] | undefined {
  const hay = location.toLowerCase()
  if (!hay.trim()) return undefined
  for (const region of ELDORIA_REGIONS) {
    const spaced = region.id.replaceAll("_", " ")
    if (hay.includes(region.name.toLowerCase()) || hay.includes(spaced) || hay.includes(region.id)) {
      return region.id
    }
  }
  if (hay.includes("ashbound") || hay.includes("marches")) return "ashbound_marches"
  return undefined
}

/** ~400 tokens — keep dense, no filler. */
export function formatWorldBibleForPrompt(focusRegionId?: string): string {
  if (focusRegionId) {
    const region = ELDORIA_REGIONS.find((r) => r.id === focusRegionId)
    const regionLine = region ? `${region.name}: ${region.mood}` : focusRegionId
    return `## ELDORIA (focused)
Tone: romantasy novel — sensory prose, dangerous beauty, consequences that linger.
Central mystery — ${ELDORIA_CENTRAL_MYSTERY.title}: ${ELDORIA_CENTRAL_MYSTERY.hook}
Current region focus: ${regionLine}
Keep local colour; full realm knowledge is not needed this beat.`
  }
  const regions = ELDORIA_REGIONS.map((r) => `- ${r.name}: ${r.mood}`).join("\n")
  const factions = ELDORIA_FACTIONS.map((f) => `- ${f.name} — wants: ${f.want}`).join("\n")
  return `## ELDORIA (setting bible)
Tone: romantasy novel — sensory prose, dangerous beauty, earned intimacy, consequences that linger.
Central mystery — ${ELDORIA_CENTRAL_MYSTERY.title}: ${ELDORIA_CENTRAL_MYSTERY.hook}
Arc threads: ${ELDORIA_CENTRAL_MYSTERY.arcs.join(" | ")}

Regions:
${regions}

Factions:
${factions}

Rules of the world: magic costs something (memory, blood, oaths). Politics and desire intertwine. Violence is real; victory rarely clean.`
}