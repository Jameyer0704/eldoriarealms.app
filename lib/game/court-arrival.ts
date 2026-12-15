import { courtThreads, isTideComplete, tideView, type TideSave } from "./tideglass"

// Only authored text derived from a validated chapter goes to the narrator.
// The same arrival is available when the opening stream cannot finish.
export function courtArrival(save: TideSave | undefined) {
  if (!save || !isTideComplete(save)) return
  const ending = save.moves[3]
  const toll = save.moves[7]
  const sign =
    toll === "break"
      ? "Twelve hand lamps shine through the windows of the Sunken Court. In the silence where the fog bell used to be, you hear someone turning pages."
      : toll === "sing"
        ? "The Sunken Court has set two cups of pear wine on the bottom stair. The ferry song is written in the steam, one part for each voice."
        : toll === "pay"
          ? "An unseen singer in the Sunken Court knows every word on Neris’s slip of paper. The melody is as strange to you as the voice."
          : ending === "restore"
            ? "One lamp still burns on the stair of the Sunken Court. The other twelve have gone home with their names."
            : ending === "publish"
              ? "The minister’s empty chair has been carried down to the Sunken Court. Copies of his signature paper its gilded back."
              : "A wet rope trails from the secret ferry into the Sunken Court. The minister’s boots are drying beside it."
  const view = tideView(save)
  const courtLine = view.witnessWatch?.courtLine ?? view.archive?.courtLine
  const arrival = [sign, courtLine, view.evidence?.record].filter(Boolean).join(" ")
  const choices = courtThreads(save)
  return {
    cue: `Open with this consequence of the voyage: ${arrival} Do not undo the saved decisions at Lantern Quay.`,
    fallback: `${arrival}

${courtLine ? "Seraphine DuMont catches your eye. “There is a fourteenth line now.” The masked clerk holds up a ledger still dripping with seawater." : "Seraphine DuMont eases a dripping ledger out of a masked clerk’s hands. “You were the thirteenth name. Now look who signed for you.” Your signature twists into a hand you have never seen."}

[CHOICES]
${choices[0]}
${choices[1]}
${choices[2] ?? "Hold the page up to the light and trace the hidden signature"}`,
  }
}
