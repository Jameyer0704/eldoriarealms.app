import type { HomeTier } from "./types"

export const MAX_PROCEDURAL_LOCATIONS = 16
export const MAX_HOMES = 3
export const MAX_ACTIVE_JOBS = 2
export const MAX_DECOR_TAGS = 12
export const MAX_JOB_PAY_GP = 35
export const MAX_GOLD_GAIN_PER_TAG = 100
export const MAX_CRAFT_BONUS = 2
export const MAX_CRAFT_RARITY = "rare" as const

export const HOME_TIER_COST_GP: Record<HomeTier, number> = {
  room: 40,
  cottage: 120,
  townhouse: 280,
  manor: 600,
}

export const CANON_FACTION_IDS = [
  "crown",
  "silver_concord",
  "ember_pact",
  "ashbound_companies",
  "veiled_circle",
] as const

export type CanonFactionId = (typeof CANON_FACTION_IDS)[number]

/** Rival pairs — double-agent needs Deception DC 15 (narration); engine warns. */
export const FACTION_RIVALS: ReadonlyArray<[CanonFactionId, CanonFactionId]> = [
  ["crown", "veiled_circle"],
]

export const RESTRICTED_PLOT_KEYWORDS = [
  "privy vault",
  "sunken dais",
  "sunken court vault",
] as const

export const FACTION_LEAVE_REP_PENALTY = 2
export const FACTION_JOIN_MIN_REP = 1