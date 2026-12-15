// Draft text is part of the saved turn history. Keep it stable across copy edits.
export const crossings = [
  {
    id: "stairs",
    title: "Raise the tide stairs",
    stake: "Anyone can reach the court on foot. The hidden ferry loses its midnight tide.",
    draft: "I give the borrowed hour to Lantern Quay and raise the tide stairs for everyone.",
    outcome:
      "At dawn a fishmonger climbs the new stairs in her slippers. By breakfast the court has heard thirty petitions. The midnight ferry lies on dry sand.",
    item: "Dawn key",
    use: "Open the sealed gallery",
    effect: "Give the twelve a public hearing. Their testimony will be on the record.",
    spend: "I turn the Dawn key in the gallery door and give the twelve the floor.",
    ending:
      "The key breaks off in the lock, leaving the doors wide. The twelve read their accounts aloud. Every morning a clerk now takes testimony on the stairs.",
    landmark: "Lantern Quay · Public stairs",
    after: "Lantern Quay · Open hearings",
  },
  {
    id: "ferry",
    title: "Keep the night ferry",
    stake:
      "The harbor keeps a passage without a passenger list. The public stairs stay underwater.",
    draft: "I give the borrowed hour to the night ferry so it can sail without a register.",
    outcome:
      "The submerged stairs glimmer under the hull. At midnight the ferryman shuts his book and waves the first family aboard. No one has to give a name.",
    item: "Pearl fare",
    use: "Call at the Moon Garden",
    effect:
      "Bring one stranded passenger home in secret. There will be no public record of the crossing.",
    spend:
      "I pay the Pearl fare for a single stop at the Moon Garden to bring a stranded passenger home.",
    ending:
      "The pearl dissolves. A woman in a salt-stiff coat steps ashore and folds her sister into her arms. A lamp in the pear tree now marks the secret landing.",
    landmark: "Lantern Quay · Midnight ferry",
    after: "Moon Garden · Hidden landing",
  },
] as const

export type CrossingRoute = (typeof crossings)[number]
export type Crossing = {
  lead: string
  route?: CrossingRoute
  spent: boolean
}

export const dilemma =
  "Inside the quay clock, a silver hand ticks through a thirteenth hour. It can turn the tide for one crossing. Which one will you keep?"

// Only authored facts enter narrator guidance. A preview is never a saved award.
export function crossingGuidance(scene: Crossing, action: string) {
  const route = scene.route ?? crossings.find((option) => action === option.draft)
  if (!route) return scene.lead + " " + dilemma + " Leave this decision to the player."
  const spent = scene.spent || (!!scene.route && route.spend === action)
  return [
    route.outcome,
    spent
      ? route.ending + " " + route.item + " spent."
      : route.item + " held. " + route.effect + " Only if the player chooses to use it.",
    "The other crossing is closed. Keep this choice fixed. Do not grant another reward.",
  ].join(" ")
}
