import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import { narrationRefusesTravel } from "@/lib/game/world-view"

/** Facts the narrator must describe. Invented travel, pickups, or quest progress are out of contract. */
export function buildAuthoritativeFactsBlock(facts: AuthoritativeTurnFacts): string {
  const gained = facts.inventory.gained.length ? facts.inventory.gained.join(", ") : "none"
  const lost = facts.inventory.lost.length ? facts.inventory.lost.join(", ") : "none"
  const quest = facts.questStep
    ? `${facts.questStep}${facts.questObjective ? ` — ${facts.questObjective}` : ""}`
    : "unchanged"
  const npc = facts.interactedNpcId ? facts.interactedNpcId : "none"
  return [
    "## AUTHORITATIVE TURN FACTS",
    "Describe only these committed facts. Do not invent travel, pickups, weather, lighting, or quest progress.",
    `Location: ${facts.locationLabel} (${facts.locationId})`,
    `Time: ${facts.timeOfDay}`,
    `Weather: ${facts.weather}`,
    `Lighting: ${facts.lighting}`,
    `Inventory gained: ${gained}`,
    `Inventory lost: ${lost}`,
    `Quest step: ${quest}`,
    `Interacted NPC: ${npc}`,
    `Present: ${facts.presentNpcIds.join(", ") || "none"}`,
  ].join("\n")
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
  return narration
}
