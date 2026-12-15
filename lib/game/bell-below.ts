import type { TideOption, TideSave } from "./tideglass"

export const keeper = {
  name: "Neris Reed",
  age: 46,
  role: "Bell keeper",
  aim: "Retire before the drowned bell takes the last memory of her sister.",
  route: [1, 2, 0, 0],
}

const tides = {
  restore: {
    bonus: 7,
    help: "The twelve send a diver’s basket. Every family takes a turn at the winch.",
    quay: "Twelve families have set a place for you at a long table on the pier.",
  },
  publish: {
    bonus: 5,
    help: "In the abandoned customs house you found a chart of the flooded stairs.",
    quay: "Dockhands have turned the customs house into a hall for public hearings.",
  },
  hide: {
    bonus: 3,
    help: "The minister has posted guards. A ferryman shows you a narrow way in.",
    quay: "The minister watches from a balcony. The unmarked ferry slips behind him.",
  },
}

export function bellBelow(save: TideSave, name: string, relic: string, originalTie: string) {
  const [side, lens, bond, ending, invitation, salvage, answer, toll] = save.moves
  const tide = tides[ending as keyof typeof tides]
  const total = save.diveDie === undefined ? undefined : save.diveDie + tide.bonus
  const silver = salvage === "melt" || (total !== undefined && total >= 13)
  const together = answer === "share"
  const tie = !answer
    ? originalTie
    : together
      ? bond === "defy"
        ? "Reconciled"
        : bond === "dance"
          ? "Partners"
          : "Oathkeepers"
      : bond === "defy"
        ? "Rivals"
        : "Parted as friends"
  const journal: string[] = []
  let scene = ""
  let dialogue = ""
  const choices: TideOption[] = []
  if (invitation === "bell") {
    journal.push(
      "You followed a bell that rang in your own voice. With every stroke you forgot another bar of a childhood song.",
    )
    if (salvage)
      journal.push(
        salvage === "melt"
          ? side === "ferry"
            ? "Wakeglass dissolves into a pocket of air. Inside it you catch the silver clapper."
            : "The seal melts into the teeth of a key. The bell cage opens and you take the silver clapper."
          : `You rolled ${save.diveDie} + ${tide.bonus} = ${total} against 13. ${silver ? "You bring up the silver clapper." : "The clapper slips through your fingers. You surface humming one last note."}`,
      )
    if (answer)
      journal.push(
        together
          ? bond === "dance"
            ? `${name} sings the missing bars against your cheek. You promise each other a season ashore.`
            : bond === "defy"
              ? `${name} lays the register between you. You make peace and learn each other’s part.`
              : `You braid your witness threads together. ${name} takes the low harmony.`
          : `You keep the last note to yourself. ${name} accepts your decision and takes the ferry home.`,
      )
    if (toll && toll !== "court")
      journal.push(
        toll === "break"
          ? "You crack the silver clapper. The toll ends for everyone, but the ferry loses its fog signal."
          : toll === "sing"
            ? `You and ${name} bind the bell to a duet. You owe the harbor a song each winter.`
            : "The bell takes your last memory of the song. The ferry runs for another year on your gift.",
      )

    switch (save.moves.length) {
      case 5:
        scene = `Below the observatory a bronze bell swings in a room full of seawater. ${tide.help}`
        dialogue =
          "“The thirteenth name pays for the crossing in memories.” Neris Reed, the keeper, shows you a portrait with a blank face. “My sister, I think. Help me end the toll.”"
        if (lens !== "trade")
          choices.push({
            id: "melt",
            label: `Melt the ${relic}`,
            stake: "Spend your relic to recover the silver clapper without a roll.",
          })
        choices.push({
          id: "dive",
          label: "Dive through the bell cage",
          stake: `Roll d20 + ${tide.bonus} against 13. ${lens !== "trade" ? "Keep your relic. " : ""}A miss leaves the clapper below.`,
        })
        break
      case 6:
        scene = `Neris winds a tune around a pear branch. “Two voices can keep the bell fed without giving up a memory.” ${name} is waiting on the other side of the tree.`
        dialogue =
          bond === "defy"
            ? "“I still think you were wrong about the register. But I remember that song too.”"
            : bond === "dance"
              ? "“I was hoping for another dance. I’d settle for a whole winter of singing badly with you.”"
              : "“I gave my word to stand beside you. I didn’t think there would be a rehearsal.”"
        choices.push(
          {
            id: "share",
            label:
              bond === "defy"
                ? "Offer a truce"
                : bond === "dance"
                  ? "Make plans for winter"
                  : "Join the witness threads",
            stake: `Teach ${name} your song. Unlock a duet at the quay.`,
          },
          {
            id: "solo",
            label: "Keep the last note private",
            stake:
              bond === "defy"
                ? "Remain rivals. Face the bell alone."
                : "Part as friends. Face the bell alone.",
          },
        )
        break
      case 7:
        scene = `${tide.quay} The bell rises through the planks, trailing weeds and the smell of copper.`
        dialogue = silver
          ? "Neris closes your hand over the silver. “Break it and the bell falls silent for good. In fog we’ll have to light the channel by hand.”"
          : together
            ? "Neris raises her baton. “Once a year, until the sea takes this pier. Are you both sure?”"
            : "“Give it the song,” says Neris. “I’ll write down the words before you forget them.”"
        if (silver)
          choices.push({
            id: "break",
            label: "Break the silver clapper",
            stake: "End the toll forever. The ferry will need lantern keepers.",
          })
        if (together)
          choices.push({
            id: "sing",
            label: `Sing with ${name}`,
            stake: "Save every memory. Return together each winter.",
          })
        choices.push({
          id: "pay",
          label: "Give the bell your song",
          stake: "Forget the melody. Buy the ferry one year without a debt of service.",
        })
        break
      case 8:
        scene =
          toll === "break"
            ? "At the next fog, a line of hand lamps stretches out across the water. Neris hangs hers up last. She has bought a one-way ticket inland."
            : toll === "sing"
              ? `When the first snow falls, ${name} is already at the pier with two mugs of hot pear wine. Your first note brings the ferry home.`
              : "A year later the thirteenth line is wet again. A stranger sings a tune from a slip of paper in Neris’s hand. You know every word and none of the music."
        dialogue =
          "A palace skiff noses up to the steps. Seraphine’s invitation is still warm in your pocket."
    }
  }
  return { scene, dialogue, choices, journal, tie, silver, total }
}
