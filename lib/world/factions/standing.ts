import type {
  CanonFactionId,
  FactionRank,
  FactionStandingTier,
} from "@/lib/world/factions/types"

/** UI journal words (no raw numbers) — open-actions + world-systems quest journal. */
export const FACTION_STANDING_TIERS: readonly FactionStandingTier[] = [
  { id: "hunted", minReputation: -3, journalLabel: "Hunted" },
  { id: "distrusted", minReputation: -1, journalLabel: "Distrusted" },
  { id: "unknown", minReputation: 0, journalLabel: "Unknown" },
  { id: "noticed", minReputation: 1, journalLabel: "Noticed" },
  { id: "trusted", minReputation: 3, journalLabel: "Trusted" },
  { id: "champion", minReputation: 5, journalLabel: "Champion" },
] as const

export const FACTION_RANK_LABELS: Record<Exclude<FactionRank, 0>, string> = {
  1: "Initiate",
  2: "Agent",
  3: "Officer",
  4: "Inner Circle",
}

export const FACTION_JOIN_MIN_REP = 1
export const FACTION_LEAVE_REP_PENALTY = 2
export const FACTION_DOUBLE_AGENT_DECEPTION_DC = 15

export function reputationForFaction(
  reputation: Record<string, number | undefined>,
  factionId: CanonFactionId,
): number {
  return reputation[factionId] ?? 0
}

export function factionStandingTier(reputation: number): FactionStandingTier {
  let tier = FACTION_STANDING_TIERS[0]!
  for (const row of FACTION_STANDING_TIERS) {
    if (reputation >= row.minReputation) tier = row
  }
  return tier
}

export function factionStandingLabel(reputation: number): string {
  return factionStandingTier(reputation).journalLabel
}

export function minimumReputationForRank(targetRank: Exclude<FactionRank, 0>): number {
  return targetRank
}

export function canJoinFaction(reputation: number): boolean {
  return reputation >= FACTION_JOIN_MIN_REP
}

export function canRankUp(
  reputation: number,
  currentRank: FactionRank,
): boolean {
  if (currentRank <= 0 || currentRank >= 4) return false
  return reputation >= currentRank + 1
}

export function rankLabel(rank: FactionRank): string | null {
  if (rank === 0) return null
  return FACTION_RANK_LABELS[rank]
}