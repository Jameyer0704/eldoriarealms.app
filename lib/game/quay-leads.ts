import type { TideSave } from "./tideglass"

const leads = {
  exchange: {
    option: {
      id: "trace",
      label: "Trace the release at the print stall",
      stake: "Let the printer see your signature to learn how the clerk copied it.",
    },
    hint: "The printer has hung a row of wet signatures on a line. One has your peculiar slant.",
    item: "Copper signature plate",
    record:
      "The printer sees your signature and gives you its copper plate. It was cut a year before your arrival.",
    scene:
      "The letters run backwards across the copper. A chip in the last stroke catches your thumb. On the back, a date from last winter.",
    dialogue:
      "“A woman in a salt mask paid for thirteen,” the printer says. “She left yours behind.”",
    draft: "I show Seraphine the copper plate and ask who bought my signature last winter.",
    goal: "Identify the buyer in the salt mask.",
    question: "My own name is on the printer’s line. Will you help me find the other eleven?",
    reply: "I ask the printer for the names that hung beside ours.",
  },
  rota: {
    option: {
      id: "match",
      label: "Compare the keys at the lockhouse",
      stake: "Break the ribbon on the second key. The clerk will know you checked.",
    },
    hint: "The lockhouse keeps a wax impression of every key issued for the night watch.",
    item: "Wax key impression",
    record:
      "You break the ribbon and take a wax impression. Both keys open the clerk’s private door.",
    scene:
      "The keeper sets both keys into the same hollow in the wax. The brass cools. One signature vanishes from the roster.",
    dialogue:
      "“There should be a key for each side of the door,” the keeper whispers. “Whoever signed for you wants you both on the inside.”",
    draft: "I present the wax impression and ask why both keys open the clerk’s private door.",
    goal: "Find a way out of the clerk’s room before tonight’s watch.",
    question: "I’ve found a window that opens over the canal. Can we leave a boat there?",
    reply: "I arrange for a boat to wait below the clerk’s window at the change of watch.",
  },
  signal: {
    option: {
      id: "answer",
      label: "Answer the customs house",
      stake: "Show your position to whoever holds the other lamp.",
    },
    hint: "A shutter below the painted window opens just wide enough for a hand.",
    item: "Blue glass lens",
    record: "You reveal your position. A courier slips you a blue lens that shows a second harbor.",
    scene:
      "A child in a courier’s cap holds a blue disc up to your eye. Through it the customs house is a wharf, lined with boats. Your companion is aboard the first.",
    dialogue:
      "“It’s tomorrow in there,” the courier says. “I was to give you this if you answered.”",
    draft: "I ask Seraphine to look through the blue lens and tell me which harbor she sees.",
    goal: "Find the ferry in tomorrow’s harbor.",
    question: "I saw you on the pier through blue glass. Did you see me on the water?",
    reply: "I draw the ferry I saw through the blue lens and send the sketch upstairs.",
  },
} as const

export type QuayMove = (typeof leads)[keyof typeof leads]["option"]["id"]

export function quayLead(save: TideSave) {
  const decision = save.moves.at(12)
  if (decision !== "exchange" && decision !== "rota" && decision !== "signal") return
  const lead = leads[decision]
  return {
    option: lead.option,
    hint: lead.hint,
    evidence: save.moves[13] === lead.option.id ? lead : undefined,
  }
}
