import { isCanonFactionId } from "@/lib/world/factions/catalog"
import { requiresDoubleAgentCheck, rivalryReputationShifts } from "@/lib/world/factions/rivalries"
import {
  FACTION_JOIN_MIN_REP,
  FACTION_LEAVE_REP_PENALTY,
  canJoinFaction,
  canRankUp,
  reputationForFaction,
} from "@/lib/world/factions/standing"
import type {
  CanonFactionId,
  FactionAction,
  FactionMembershipRow,
  FactionTransitionResult,
  ReputationMap,
} from "@/lib/world/factions/types"

export interface FactionTransitionContext {
  reputation: ReputationMap
  memberships: readonly FactionMembershipRow[]
  currentTurn: number
  /** Set when narration resolved a successful Deception DC 15 for double-agent join. */
  doubleAgentCleared?: boolean
}

export function applyReputationDelta(
  reputation: ReputationMap,
  factionId: CanonFactionId,
  delta: number,
): { reputation: ReputationMap; ripple: Partial<Record<CanonFactionId, number>> } {
  const next = { ...reputation }
  const base = reputationForFaction(next, factionId)
  next[factionId] = base + delta
  const ripple = rivalryReputationShifts(factionId, delta)
  for (const [rival, rivalDelta] of Object.entries(ripple) as [CanonFactionId, number][]) {
    const cur = reputationForFaction(next, rival)
    next[rival] = cur + rivalDelta
  }
  return { reputation: next, ripple }
}

export function evaluateFactionAction(
  action: FactionAction,
  factionId: string,
  ctx: FactionTransitionContext,
): FactionTransitionResult {
  if (!isCanonFactionId(factionId)) return { ok: false, reason: "unknown_faction" }
  const rep = reputationForFaction(ctx.reputation, factionId)
  const row = ctx.memberships.find((m) => m.factionId === factionId)

  if (action === "join") {
    if (!canJoinFaction(rep)) return { ok: false, reason: "reputation_too_low" }
    if (row && row.rank > 0) return { ok: false, reason: "already_member" }
    if (
      requiresDoubleAgentCheck(ctx.memberships, factionId) &&
      !ctx.doubleAgentCleared
    ) {
      return { ok: false, reason: "rival_faction_requires_deception" }
    }
    return {
      ok: true,
      membership: { factionId, rank: 1, joinedTurn: ctx.currentTurn },
    }
  }

  if (action === "rank_up") {
    if (!row || row.rank <= 0) return { ok: false, reason: "not_a_member" }
    if (row.rank >= 4) return { ok: false, reason: "cannot_rank_up" }
    if (!canRankUp(rep, row.rank)) return { ok: false, reason: "reputation_too_low" }
    return {
      ok: true,
      membership: {
        factionId,
        rank: (row.rank + 1) as 1 | 2 | 3 | 4,
        joinedTurn: row.joinedTurn,
      },
    }
  }

  if (action === "leave") {
    if (!row || row.rank <= 0) return { ok: false, reason: "not_a_member" }
    return {
      ok: true,
      membership: { factionId, rank: 0, joinedTurn: row.joinedTurn, leftTurn: ctx.currentTurn },
      reputationDelta: { [factionId]: -FACTION_LEAVE_REP_PENALTY },
    }
  }

  return { ok: false, reason: "unknown_action" }
}

export function worldStateConsequenceForReputation(
  factionId: CanonFactionId,
  reputation: number,
): string | null {
  if (reputation >= 5) {
    return `${factionId}: faction officers recognize the heroine's banner in passing beats.`
  }
  if (reputation <= -2) {
    return `${factionId}: sworn agents may interfere with travel in their home region.`
  }
  return null
}

export { FACTION_JOIN_MIN_REP, FACTION_LEAVE_REP_PENALTY }