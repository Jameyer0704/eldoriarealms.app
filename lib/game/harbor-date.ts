export type DateDecision = "vow" | "voyage"

type PromiseKept = {
  label: string
  detail: string
  place: "garden" | "quay"
  title: string
  scene: string
  reply: string
  item: string
  callback: string
  memory: string
}

type DateStory = {
  name: string
  opening: string
  question: string
  choices: Record<DateDecision, PromiseKept>
}

const ysra: DateStory = {
  name: "Ysra Venn",
  opening:
    "The fiddler packs up. Ysra hums the rest of the tune against your shoulder. A pear blossom catches in your cloak.",
  question:
    "“I know how to get people across,” she says. “It’s the bit where I ask someone to stay that gives me trouble.”",
  choices: {
    vow: {
      label: "Save me a seat on shore",
      detail: "Keep one morning a week for breakfast under the pears.",
      place: "garden",
      title: "The second cup",
      scene:
        "Two cups wait on the garden wall. The ferry sails without its captain. Ysra watches it leave, then shuffles closer until your knees touch.",
      reply:
        "“My sister took the watch. I told her I had an engagement.” She blushes. “I may have practiced that word.”",
      item: "Blue teacup",
      callback: "Your pear blossom floats in the tea. The blue cup is yours every seventh morning.",
      memory:
        "You and Ysra Venn keep every seventh morning free for breakfast under the pears. She saves the blue teacup for you and floats a pear blossom in it.",
    },
    voyage: {
      label: "Teach me your secret crossing",
      detail: "Join Ysra at the helm and find the cove she keeps off the ferry route.",
      place: "quay",
      title: "A cove for two",
      scene:
        "A skiff rocks against the lowest stair. Ysra has painted a crooked little pear on the bow. This time she gives you the tiller and sits beside you.",
      reply:
        "“Steer for the gap between those lamps. If we miss the turn, I’ll have you to myself for another hour.”",
      item: "Cove map",
      callback: "A pressed pear blossom marks the turn on a map only the two of you can read.",
      memory:
        "Ysra Venn taught you her secret crossing. You steer the skiff with the painted pear, following the pressed pear blossom on your private cove map.",
    },
  },
}

const orren: DateStory = {
  name: "Orren Vale",
  opening:
    "Orren misses the last step on purpose. When you laugh, he draws a tiny seventh step on his cuff. A pear blossom slips between your hands.",
  question:
    "“I’ve accounted for every minute until dawn.” He turns his watch face down. “Would you help me waste a few?”",
  choices: {
    vow: {
      label: "Keep the seventh step for us",
      detail: "Make a private dance of his mistake, here beneath the pear trees.",
      place: "garden",
      title: "Seven beats to a bar",
      scene:
        "Orren has persuaded the fiddler to add one beat to the waltz. The entire garden stumbles. You and the astronomer turn together, perfectly in time.",
      reply:
        "“There.” His thumb traces a small circle on your palm. “For once, the world is a little slow.”",
      item: "Music book",
      callback:
        "Your pear blossom marks the only page in his music book with two sets of footprints.",
      memory:
        "You and Orren Vale share a private seventh step in the garden waltz. Your pear blossom marks the duet in his music book.",
    },
    voyage: {
      label: "Chase the last star to the pier",
      detail: "Take Orren beyond the tower to catch a star under the water.",
      place: "quay",
      title: "The star beneath the pier",
      scene:
        "Orren lies on his stomach on the pier, his fine coat in a puddle. He makes room. In the lens between you, a star glows in the water long after the sky turns pink.",
      reply:
        "“We can name it anything we like,” he whispers. “I’m rather fond of the sound you made when you saw it.”",
      item: "Dawn lens",
      callback: "A pear blossom set in the rim frames your star in five small points of light.",
      memory:
        "You and Orren Vale meet on the pier to find your reflected star at sunrise. A pear blossom frames it in the dawn lens.",
    },
  },
}

export function harborDate(ally: string): DateStory | undefined {
  if (ally === ysra.name || ally === "Ysra") return ysra
  if (ally === orren.name || ally === "Orren") return orren
}

// A compact saved choice should yield the same callback even after chat expires.
export function dateMemory(ally: string, decision: DateDecision): string {
  if (decision !== "vow" && decision !== "voyage") return ""
  return harborDate(ally)?.choices[decision].memory ?? ""
}
