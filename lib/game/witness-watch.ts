import type { TideOption, TideSave } from "./tideglass"

export type WatchMove = "loft" | "exchange" | "rota" | "signal"

export function witnessWatch(save: TideSave, name: string, hasWrit: boolean) {
  if (save.moves[10] !== "witness" || save.moves[11] !== "loft") return
  const captain = save.moves[0] === "ferry"
  const partner = save.moves[2] === "dance"
  const truce = save.moves[2] === "defy"
  const decision = save.moves.at(12)
  const journal = [
    `You take the back stairs to the room above the archives. ${name} has found an old clause in the witness oath.`,
  ]

  const choices: TideOption[] = []
  if (!decision) {
    if (hasWrit)
      choices.push({
        id: "exchange",
        label: "Exchange the mirror writ",
        stake: `Release ${name} today. The archive keeps your only copy under seal.`,
      })
    choices.push(
      {
        id: "rota",
        label: "Sign for alternate nights",
        stake: "Split the season between you. Give the palace your name on a second ledger.",
      },
      {
        id: "signal",
        label: "Agree on a window signal",
        stake: `${name} stays for the season. Keep your name off the roster and watch for a light.`,
      },
    )
    return {
      journal,
      choices,
      decision,
      scene: captain
        ? "An orange peel sails down the rain gutter. Ysra leans out after it, laughing. On the sill, a book lies open beneath a chipped blue cup."
        : "Through a hole in the roof, a single star shines on Orren’s open book. He has drawn its little silver twin beside a line of the oath.",
      dialogue:
        (partner
          ? "“I moved the desk for our dance. Will you stay for the first song?” A hand opens beside yours. "
          : truce
            ? "“You’ll enjoy this. The clerk who swore we’d never agree has left us a loophole.” A finger taps the last line. "
            : "“Look at the original wording.” A thumbnail lifts a strip of pasted paper. ") +
        (hasWrit
          ? "“A paper witness can take my place. But then who will hold your copy?”"
          : "“Two people may share a watch. Or I can keep it and send word from this window.”"),
      goal: hasWrit
        ? "Decide whether to trade the writ for your witness’s freedom."
        : "Choose between sharing the watch and keeping a signal from shore.",
    }
  }

  if (decision === "exchange") {
    journal.push(
      `You surrender the mirror writ under seal. The archive releases ${name} from the entire season of service. The ferry routes stay secret.`,
    )
    return {
      journal,
      choices,
      decision,
      place: captain ? "Lantern Quay" : "Tide Observatory",
      scene: captain
        ? "The first ferry sets out before sunrise. Ysra stands at the wheel in her good coat, a strip of the cancelled oath fluttering from her cuff."
        : "A silver beam sweeps the quay. From the observatory Orren projects a tiny star onto the cobbles at your feet. It follows you all the way to the pier.",
      dialogue: partner
        ? "In your pocket, a note reads, “Our season is ours again. Shall we find that house?”"
        : truce
          ? "A note waits under the mooring rope. “I owe you a fair hearing. Name the day.”"
          : "A note in the margin of your ticket reads, “The clerk signed my release in your handwriting.”",
      courtLine: `${name} is free. The sealed mirror writ stands in the witness box, and the release bears a copy of your handwriting.`,
      draft: `I show Seraphine the release for ${name} and ask who copied my hand.`,
      goal: "Find out who signed the release in your handwriting.",
    }
  }
  if (decision === "rota") {
    journal.push(
      `You and ${name} sign for alternate nights. The palace records your name twice. Tonight is your watch.`,
    )
    return {
      journal,
      choices,
      decision,
      place: "Off duty at Lantern Quay",
      scene:
        "A parcel waits on the bollard. Inside are two brass keys, each warm on a different side. Your name appears twice on the duty slip.",
      dialogue: partner
        ? "“We get an hour together at the changing of the watch,” the note says. “I’ve asked the musicians to come early.”"
        : "“I’ll take tomorrow,” the note says. “Check the second signature before you turn the key.”",
      courtLine: `You share the watch with ${name}. A clerk presents two brass keys and a roster with your name twice. Tonight is your duty.`,
      draft: "I compare the two signatures on the roster before taking my first watch.",
      goal: "Compare both signatures before tonight’s watch.",
    }
  }
  if (decision !== "signal") return
  journal.push(
    `${name} keeps the full season in the chambers. You agree on two flashes for danger and one for home. You sign nothing.`,
  )
  return {
    journal,
    choices,
    decision,
    place: "Witness chambers",
    scene:
      "One light appears above the archives. Then a second. Across the water, a window in the empty customs house repeats the warning.",
    dialogue: captain
      ? "You remember Ysra’s last instructions. “Count the windows as well as the flashes.”"
      : "You remember Orren tracing a line across the chart. “Light travels both ways. Someone else may answer.”",
    courtLine: `${name} remains on watch all season. Two warning lights from the witness chambers have been answered by the empty customs house.`,
    draft: "I ask Seraphine who has a key to the empty customs house.",
    goal: "Trace the answering light in the customs house.",
  }
}
