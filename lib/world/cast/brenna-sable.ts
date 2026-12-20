import type { CastNpcDefinition } from "@/lib/world/cast/types"

/**
 * New female romance leads (audience-parity.md §3). Standalone export —
 * register in npc-cast when content stream wires them in.
 */
export const BRENNA_KESTREL: CastNpcDefinition = {
  id: "brenna_kestrel",
  name: "Brenna Kestrel",
  role: "Frosthold rival knight",
  voice: "proud, competitive, dry humor, loyal once beaten fairly",
  traits: ["knight", "rival", "honor-bound"],
  want: "Win back her hold's honor beside or against Theron",
  secret: "She hates being underestimated more than she hates losing",
  flaw: "Hates being underestimated",
  gender: "woman",
  romanceable: true,
  region: "Frosthold",
  age: 28,
  archetype: "rivals-to-lovers",
  tells: ["Adjusts gauntlet straps when challenged", "Smirks before a fair strike"],
}

export const SABLE_MARR: CastNpcDefinition = {
  id: "sable_marr",
  name: "Sable Marr",
  role: "Emberforge caravan guard and blade-for-hire",
  voice: "calm, capable, quietly funny, protective",
  traits: ["guard", "blademaster", "protective"],
  want: "Earn enough to free her brother from a Company contract",
  secret: "Carries guilt for leaving him when she took the contract",
  flaw: "Carries guilt for leaving her brother",
  gender: "woman",
  romanceable: true,
  region: "Emberforge",
  age: 26,
  archetype: "loyal-companion",
  tells: ["Counts exits before she sits", "Hums when the fire is safe"],
}

export const BRENNA_SABLE_CAST: CastNpcDefinition[] = [BRENNA_KESTREL, SABLE_MARR]