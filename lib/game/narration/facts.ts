import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import type { NarrationNpcVoice } from "@/lib/game/narration/types"

export function buildAuthoritativeFactsBlock(
  facts: AuthoritativeTurnFacts,
  present?: readonly NarrationNpcVoice[],
): string {
  const gained = facts.inventory.gained.length ? facts.inventory.gained.join(", ") : "none"
  const lost = facts.inventory.lost.length ? facts.inventory.lost.join(", ") : "none"
  const quest = facts.questStep
    ? `${facts.questStep}${facts.questObjective ? ` — ${facts.questObjective}` : ""}`
    : "unchanged"
  const npc = facts.interactedNpcId ? facts.interactedNpcId : "none"
  const presentLine =
    present && present.length > 0
      ? present.map((row) => `${row.name} (${row.id})`).join(", ")
      : facts.presentNpcIds.join(", ") || "none"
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
    `Present: ${presentLine}`,
    "If a fact says none or unchanged, do not narrate that change.",
  ].join("\n")
}

export function factsFingerprint(facts: AuthoritativeTurnFacts): string {
  return [
    facts.locationId,
    facts.timeOfDay,
    facts.weather,
    facts.lighting,
    facts.inventory.gained.join(","),
    facts.inventory.lost.join(","),
    facts.questStep ?? "",
    facts.presentNpcIds.join(","),
  ].join("|")
}
