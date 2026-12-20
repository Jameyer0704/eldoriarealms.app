export const CANON_FACTION_IDS = [
  "crown",
  "silver_concord",
  "ember_pact",
  "ashbound_companies",
  "veiled_circle",
] as const

export type CanonFactionId = (typeof CANON_FACTION_IDS)[number]

export type FactionRank = 0 | 1 | 2 | 3 | 4

export interface FactionDefinition {
  id: CanonFactionId
  name: string
  publicFace: string
  secretAgenda: string
  emblemAesthetic: string
  /** Primary region of influence (bible / content batches). */
  homeRegionId:
    | "harbor_estuary"
    | "rivervale"
    | "llerivalen"
    | "silvergale"
    | "frosthold"
    | "emberforge"
    | "silkwood"
    | "ashbound_marches"
}

export interface FactionStandingTier {
  id: string
  minReputation: number
  journalLabel: string
}

export type FactionMembershipRow = {
  factionId: CanonFactionId
  rank: FactionRank
  joinedTurn?: number
  leftTurn?: number
}

export interface ReputationMap {
  [factionId: string]: number | undefined
}

export type FactionAction = "join" | "rank_up" | "leave"

export type FactionTransitionResult =
  | { ok: true; membership?: FactionMembershipRow; reputationDelta?: Partial<Record<CanonFactionId, number>> }
  | { ok: false; reason: string }