import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import { buildAuthoritativeFactsBlock as buildFactsBlock } from "@/lib/game/narration/facts"
import { finalizeNarrationTurn, runNarrationTurn } from "@/lib/game/narration/pipeline"
import { findNarrationContradictions } from "@/lib/game/narration/postcheck"
import { repairNarrationAgainstFacts } from "@/lib/game/narration/repair"
import type { NarrationGenerator, NarrationNpcVoice, NarrationTurnOutput } from "@/lib/game/narration/types"
import { narrationRefusesTravel } from "@/lib/game/world-view"

/** Facts the narrator must describe. Invented travel, pickups, or quest progress are out of contract. */
export function buildAuthoritativeFactsBlock(facts: AuthoritativeTurnFacts): string {
  return buildFactsBlock(facts)
}

export function narratorClaimedUncommittedTravel(
  narration: string,
  committedLocationLabel: string,
  previousLocationLabel: string,
): boolean {
  if (narrationRefusesTravel(narration)) return false
  const arrived = narration.toLowerCase()
  const dest = committedLocationLabel.toLowerCase()
  const prev = previousLocationLabel.toLowerCase()
  if (dest === prev) {
    return /\b(arrive|arrived|reach|reached|enter|entered)\b/.test(arrived) && !arrived.includes(dest)
  }
  return false
}

export function stripUncommittedPickupClaims(narration: string, gained: readonly string[]): string {
  if (gained.length > 0) return narration
  return repairNarrationAgainstFacts(narration, {
    locationId: "unknown",
    locationLabel: "here",
    timeOfDay: "dusk",
    weather: "fair",
    lighting: "dusk",
    inventory: { gained: [], lost: [] },
    presentNpcIds: [],
  }).narration
}

export function narrationContradictsFacts(
  narration: string,
  facts: AuthoritativeTurnFacts,
  present?: readonly NarrationNpcVoice[],
): boolean {
  return findNarrationContradictions(narration, facts, present).length > 0
}

export function finalizeCommittedNarration(input: {
  raw: string
  facts: AuthoritativeTurnFacts
  previousNarration?: string
  presentNpcs?: NarrationNpcVoice[]
  rollPending?: boolean
}): NarrationTurnOutput {
  return finalizeNarrationTurn(input)
}

export async function regenerateCommittedNarration(input: {
  raw: string
  facts: AuthoritativeTurnFacts
  previousNarration?: string
  presentNpcs?: NarrationNpcVoice[]
  rollPending?: boolean
  generate: NarrationGenerator
  prompt?: string
}): Promise<NarrationTurnOutput> {
  return runNarrationTurn(input)
}
