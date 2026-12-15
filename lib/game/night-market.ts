export type FinchPath = "town" | "bond"
export type MarketChoice = "listen" | "trade"

const scenes = {
  town: {
    place: "The tide-stairs night market",
    detail:
      "A narrow market curls down the old tide stairs, its canvas awnings lit from below by blue glass.",
    npc: "Edda Noll, 46 · keeper of the name stall",
    greeting:
      "“Tavia’s little bird brought half the quay talking,” Edda says, weighing a brass token in her palm. “What should a name cost?”",
    choices: [
      {
        id: "listen",
        label: "Hear the dockhands’ account",
        stake: "Let the people who waited tell it their way.",
      },
      {
        id: "trade",
        label: "Ask Edda to trade a name for a safe berth",
        stake: "See how the market weighs safety against a name.",
      },
    ],
    results: {
      listen:
        "Edda sets down the token. A dockhand rolls up her sleeve. Six little boats sail around her wrist in faded ink. “Those were the only records my mother trusted.”",
      trade:
        "Edda turns the token over without taking it. “A berth can be bought. A name given away comes back with a price.” She chalks SAFE PASSAGE on a slate and leaves the name column blank.",
    },
  },
  bond: {
    place: "The lantern-glass arcade",
    detail:
      "Behind the tide stairs, mirrored lanterns make a small arcade of warm light. One stall has left two cups beside a mended glass bird.",
    npc: "Edda Noll, 46 · glass-mender and market keeper",
    greeting:
      "“Tavia left this bird here to cool,” Edda says. “It has a new seam. It still catches the light.”",
    choices: [
      {
        id: "listen",
        label: "Ask how the bird was mended",
        stake: "Hear what Edda noticed while the glass cooled.",
      },
      {
        id: "trade",
        label: "Offer to share the late tea",
        stake: "Stay for a quiet conversation beside the lanterns.",
      },
    ],
    results: {
      listen:
        "Edda traces the pale seam with one careful finger. “The old crack is still there. I gave it somewhere else to carry the light.” The lantern turns, and the bird’s shadow becomes two wings.",
      trade:
        "Edda pours the second cup. She tells you about the first market she kept, when the tide rose through the floorboards and everyone passed the tea kettle hand to hand. For a moment, the arcade feels like a room kept open for company.",
    },
  },
} as const

export function nightMarketScene(path: FinchPath) {
  return scenes[path]
}

export function nightMarketOutcome(path: FinchPath, choice: MarketChoice) {
  return scenes[path].results[choice]
}
