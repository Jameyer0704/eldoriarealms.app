export const SAMPLE_SCENARIO_ID = "briarwood-mystery" as const

export interface SampleRoll {
  natural: number
  modifier: number
  total: number
  outcome: "success"
}

export interface SampleChoice {
  id: "bold" | "clever" | "diplomatic"
  label: "Bold" | "Clever" | "Diplomatic"
  roll: SampleRoll
  outcome: string
}

export interface SampleTurnPreview {
  scenarioId: typeof SAMPLE_SCENARIO_ID
  kicker: string
  scene: string
  choices: readonly [SampleChoice, SampleChoice, SampleChoice]
}

export const SAMPLE_TURN_PREVIEW: SampleTurnPreview = {
  scenarioId: SAMPLE_SCENARIO_ID,
  kicker: "Preview a turn in Eldoria",
  scene:
    "Lanterns gutter over the Briarwood's empty corner stool, where a cider still throws a little steam. Kael Thornmantle keeps the rag in his hand and will not look at the door.",
  choices: [
    {
      id: "bold",
      label: "Bold",
      roll: { natural: 18, modifier: 3, total: 21, outcome: "success" },
      outcome:
        "You step into the yard and the lantern finds a boot print still filling with rain. Kael is beside you before the next knock reaches the front door.",
    },
    {
      id: "clever",
      label: "Clever",
      roll: { natural: 16, modifier: 2, total: 18, outcome: "success" },
      outcome:
        "You stay by the cider and watch the wet glass. A hooded traveler reaches the door, sees the full mug, and turns back into the lane.",
    },
    {
      id: "diplomatic",
      label: "Diplomatic",
      roll: { natural: 19, modifier: 1, total: 20, outcome: "success" },
      outcome:
        "You ask, quietly, whose mug is cooling on the empty stool. Kael finally meets your eye and asks you to walk the yard with him.",
    },
  ],
}

export function sampleChoiceById(id: string | null | undefined): SampleChoice | undefined {
  if (!id) return undefined
  return SAMPLE_TURN_PREVIEW.choices.find((choice) => choice.id === id)
}