import type { TideOption, TideSave } from "./tideglass"

export const seals = { l: "Lantern", b: "Bell", m: "Moon" } as const
export type Seal = keyof typeof seals
const orders = ["lbm", "lmb", "blm", "bml", "mlb", "mbl"] as const
export type Impression = (typeof orders)[number]
export type ArchiveMove = "archive" | Impression | "mirror" | "pledge" | "witness" | "shelter"

export function describeOrder(order: string) {
  return [...order].map((mark) => seals[mark as Seal]).join(" → ")
}

const riddles = {
  break: {
    clue: "The last mark is the Moon. Set the Lantern immediately before the Bell.",
    answer: "lbm",
    arrival: "The lantern keepers send you to a door you can only see when the channel goes dark.",
  },
  sing: {
    clue: "The Moon opens the song. The Lantern comes just before the Bell.",
    answer: "mlb",
    arrival:
      "Under the winter pier a third voice joins your duet. It comes from behind a green copper door.",
  },
  pay: {
    clue: "The Bell is first. The Moon stands between the Bell and the Lantern.",
    answer: "bml",
    arrival:
      "The lost tune comes back for a single bar. Behind a green copper door someone is humming it backwards.",
  },
}

// A confirmed impression is one saved move. Never trust a success flag or
// an item supplied by the browser. Derive both from the earlier voyage.
export function saltArchive(
  save: TideSave,
  name: string,
  relic: string | undefined,
  silver: boolean,
) {
  const [, , , , , , bond, toll, door, impression, decision] = save.moves
  if (door !== "archive") return
  const riddle = riddles[toll as keyof typeof riddles]
  const correct = impression === riddle.answer
  const price = silver ? "silver clapper" : relic
  const journal = [
    "You followed the tide stairs below the quay to the Salt Archive. Every book on the shelves bears the same date. Tomorrow.",
  ]
  let scene = ""
  let dialogue = ""
  const choices: TideOption[] = []
  let courtLine = ""
  let draft = ""

  if (!impression) {
    scene = `${riddle.arrival} A press holds three loose seals. A scrap in Neris’s hand says the right impression will make a second copy of your page.`
    dialogue = `“${riddle.clue}”`
    for (const id of orders)
      choices.push({
        id,
        label: describeOrder(id),
        stake: "A correct impression earns a mirror writ. A mistake locks the press.",
      })
  } else {
    journal.push(
      `${describeOrder(impression)}. ${correct ? "The press lifts. You take a mirror writ, a perfect copy of your page." : "The press locks. The letters needed " + describeOrder(riddle.answer) + "."}`,
    )
    if (!decision) {
      scene =
        "In the Hall of Echoes, you turn the original page over. A map of every hidden crossing runs through the veins of your signature."
      dialogue =
        "“The palace wants the routes,” says Seraphine DuMont. “I can hide them. But to accuse the palace in public I need a copy, a deposit or a witness.”"
      if (correct)
        choices.push({
          id: "mirror",
          label: "File the mirror writ",
          stake: "Spend the writ. Expose the bargain and redact the crossings.",
        })
      else if (price)
        choices.push({
          id: "pledge",
          label: `Deposit the ${price}`,
          stake: "Give up the item to open a public hearing. The crossings stay on record.",
        })
      if (bond === "share")
        choices.push({
          id: "witness",
          label: `Call ${name} to testify`,
          stake: "Hide the routes together. Your witness must stay at court for a season.",
        })
      choices.push({
        id: "shelter",
        label: "Leave the page with Seraphine",
        stake: "Keep the ferry’s secret. Give Seraphine sole custody of your signature.",
      })
    } else {
      switch (decision) {
        case "mirror":
          journal.push(
            "You file the mirror writ. A public copy of the bargain survives without the ferry routes.",
          )
          scene =
            "Children on the quay are folding the printed verdict into boats. Each one floats until it reaches the black line where the map used to be."
          dialogue = "“A city full of witnesses,” says Seraphine. “Try making them all forget.”"
          courtLine = "A paper boat carrying the redacted verdict sails down the marble stairs."
          draft = "I unfold the paper verdict and ask who tried to buy the hidden crossings."
          break
        case "pledge":
          journal.push(
            `You deposit the ${price} as surety. The hearing begins with the map still on record.`,
          )
          scene =
            "Two inspectors wait at the ferry with a map and a polite request for passage. The captain has already painted a new name on the hull."
          dialogue =
            "Seraphine sends a receipt folded into a very small fish. “Bring this to the hearing.”"
          courtLine = `The clerk has set your ${price} behind glass as surety for a hearing.`
          draft = "I present my paper fish receipt and demand a hearing before the ferry sails."
          break
        case "witness":
          journal.push(
            `${name} enters palace service for a season to protect the hidden crossings.`,
          )
          scene = `The ferry is running again. In the empty seat beside you lies a letter in ${name}’s hand, folded as neatly as a sail.`
          dialogue =
            "“I have a room above the archives. The roof leaks and the view is splendid. Come see.”"
          courtLine = `${name} is serving a season as a witness. A letter waits above the archives.`
          draft = `I take the stairs to ${name}’s room and ask what the palace has demanded.`
          break
        case "shelter":
          journal.push("Seraphine keeps the only signed page. The ferry routes stay hidden.")
          scene =
            "The tide stairs are gone. The ferry leaves without inspection. At the bottom of your cup is a tiny, perfect copy of your thumbprint."
          dialogue =
            "Seraphine takes the cup before you can lift it. “You trusted me with a name. That deserves an explanation.”"
          courtLine =
            "Seraphine slips the only signed page inside her sleeve as the clerk approaches."
          draft = "I ask Seraphine why my thumbprint appeared in the cup."
      }
    }
  }

  return { journal, scene, dialogue, choices, courtLine, draft, correct, price, decision }
}
