export type {
  CanonFactionId,
  FactionAction,
  FactionDefinition,
  FactionMembershipRow,
  FactionRank,
  FactionStandingTier,
  FactionTransitionResult,
  ReputationMap,
} from "@/lib/world/factions/types"
export { CANON_FACTION_IDS } from "@/lib/world/factions/types"
export { FACTION_CATALOG, factionById, isCanonFactionId } from "@/lib/world/factions/catalog"
export {
  FACTION_DOUBLE_AGENT_DECEPTION_DC,
  FACTION_JOIN_MIN_REP,
  FACTION_LEAVE_REP_PENALTY,
  FACTION_RANK_LABELS,
  FACTION_STANDING_TIERS,
  canJoinFaction,
  canRankUp,
  factionStandingLabel,
  factionStandingTier,
  minimumReputationForRank,
  rankLabel,
  reputationForFaction,
} from "@/lib/world/factions/standing"
export {
  FACTION_RIVAL_PAIRS,
  factionRivals,
  factionsAreRivals,
  requiresDoubleAgentCheck,
  rivalryReputationShifts,
} from "@/lib/world/factions/rivalries"
export {
  applyReputationDelta,
  evaluateFactionAction,
  worldStateConsequenceForReputation,
} from "@/lib/world/factions/consequences"