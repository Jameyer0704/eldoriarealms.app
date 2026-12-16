import type { FinchPath, MarketChoice } from "./night-market"

export const shutters = ["Boat", "Star", "Wave"] as const
export type Shutter = (typeof shutters)[number]

type Signal = {
  clue: string
  order: readonly [Shutter, Shutter, Shutter]
  reply: string
}

const signals = {
  town: {
    listen: {
      clue: "The dockhand points to a boat on her wrist. “A wave lifts her. What does she touch in the sky?”",
      order: ["Boat", "Wave", "Star"],
      reply:
        "Six pinpricks of light answer on the water. The dockhand cups her wrist around the smallest. “That’s Mum.”",
    },
    trade: {
      clue: "A star marks the top of Edda’s slate. Below it she draws a little boat riding a single wave. Read down.",
      order: ["Star", "Boat", "Wave"],
      reply:
        "Across the quay the harbor clerk swings a white lantern over an empty berth. The space for a name stays blank.",
    },
  },
  bond: {
    listen: {
      clue: "Follow the bird’s seam from tail to beak. The glass ripples like a wave, catches a star, then casts a tiny sail on the wall.",
      order: ["Wave", "Star", "Boat"],
      reply:
        "A second finch appears in the far mirror. The two shadows fold their wings together before the glass goes dark.",
    },
    trade: {
      clue: "Edda turns your cup. “First the wave that flooded us. Last the star that led us home. How did we get there?”",
      order: ["Wave", "Boat", "Star"],
      reply:
        "A kettle whistles in the arcade above you. A basket drops on a string, just big enough to send up two empty cups.",
    },
  },
} as const satisfies Record<FinchPath, Record<MarketChoice, Signal>>

export function harborSignal(path: FinchPath, choice: MarketChoice): Signal {
  return signals[path][choice]
}
