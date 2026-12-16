import type { FinchPath, MarketChoice } from "./night-market"

// Only an unchanged draft followed by a confirmed reply records a homecoming.
const questions = {
  town: {
    listen:
      "Six lights answered my signal at the tide stairs. I ask the dockhand if we can row out to her mother’s boat together.",
    trade:
      "I follow the clerk’s white lantern to the nameless berth and ask who is waiting for safe passage.",
  },
  bond: {
    listen:
      "In Edda’s mirror I saw two finches fold their wings together. I ask her to turn the glass and show me the other bird.",
    trade:
      "I set our empty cups in the hanging basket and ask Edda if we can go upstairs to meet the keeper of the kettle.",
  },
} as const satisfies Record<FinchPath, Record<MarketChoice, string>>

export function harborDraft(path: FinchPath, choice: MarketChoice) {
  return questions[path][choice]
}

export function harborAnswer(path: FinchPath, action: string) {
  return (["listen", "trade"] as const).find((choice) => harborDraft(path, choice) === action)
}
