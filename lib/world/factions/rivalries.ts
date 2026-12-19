import type { CanonFactionId } from "@/lib/world/factions/types"

/** Rival pairs — `open-actions.md` §2.3. */
export const FACTION_RIVAL_PAIRS: ReadonlyArray<readonly [CanonFactionId, CanonFactionId]> = [
  ["crown", "veiled_circle"],
]

const rivalOf = new Map<CanonFactionId, Set<CanonFactionId>>()
for (const [a, b] of FACTION_RIVAL_PAIRS) {
  if (!rivalOf.has(a)) rivalOf.set(a, new Set())
  if (!rivalOf.has(b)) rivalOf.set(b, new Set())
  rivalOf.get(a)!.add(b)
  rivalOf.get(b)!.add(a)
}

export function factionRivals(factionId: CanonFactionId): readonly CanonFactionId[] {
  return [...(rivalOf.get(factionId) ?? [])]
}

export function factionsAreRivals(a: CanonFactionId, b: CanonFactionId): boolean {
  return rivalOf.get(a)?.has(b) ?? false
}

export function requiresDoubleAgentCheck(
  existingMemberships: readonly { factionId: CanonFactionId; rank: number }[],
  targetFactionId: CanonFactionId,
): boolean {
  const active = existingMemberships.filter((m) => m.rank > 0).map((m) => m.factionId)
  return active.some((id) => factionsAreRivals(id, targetFactionId))
}

/** When standing rises sharply with one faction, rivals feel the chill (engine-applied). */
export function rivalryReputationShifts(
  factionId: CanonFactionId,
  reputationDelta: number,
): Partial<Record<CanonFactionId, number>> {
  if (reputationDelta <= 0) return {}
  const out: Partial<Record<CanonFactionId, number>> = {}
  for (const rival of factionRivals(factionId)) {
    out[rival] = -Math.min(1, reputationDelta)
  }
  return out
}