import { isTideComplete, tideView, type TideSave } from "./tideglass"

// A keepsake derived entirely from saved decisions. No additional save format
// or generated prose. Replies are suggestions until the player sends a turn.
export function courtLetter(save: TideSave) {
  if (!isTideComplete(save)) return
  const { ally, archive } = tideView(save)
  const [side, , bond, , , , answer, toll] = save.moves
  const captain = side === "ferry"
  const name = ally.name
  const witness = archive?.decision === "witness"
  const apart = answer === "solo"
  const together = answer === "share"
  const heading = witness
    ? "Above the archives"
    : apart
      ? "On the home ferry"
      : captain
        ? "From the wheelhouse"
        : "From the observatory"
  const seal = captain ? "A knot of blue thread" : "A star drawn in silver ink"
  const opening = witness
    ? captain
      ? "They gave me a room where I can see the whole channel and a rule against setting foot on a boat. I’ve taken to racing orange peels down the gutter."
      : "The roof leaks over my pillow. Through the hole I have discovered a small, unrecorded star. I shall leave it off the royal charts."
    : apart
      ? captain
        ? "We made land before the bread was cool. I sat beside a woman who knew six ways to cheat at cards. I know seven."
        : "On the crossing home I slept through a lunar eclipse. I thought you’d like to know I could."
      : captain
        ? "There are twelve fresh mugs hanging above the stove. The crew say we haven’t the room. I told them to build a shelf."
        : "I have spent the morning correcting a chart. Where the palace printed a shoal, the water is deep enough for a whole fleet."
  const news =
    toll === "sing"
      ? "I’ve marked the first night of winter for our duet."
      : toll === "break"
        ? "I still wake a breath before the bell ought to sound."
        : toll === "pay"
          ? "If anyone asks you to sing for them, send them to me."
          : ""
  let question: string
  let reply: string
  if (apart) {
    question =
      bond === "defy"
        ? "Let the harbor hear both accounts. Will you send yours under seal?"
        : "One last favor between friends. Will you tell the twelve I got home?"
    reply =
      bond === "defy"
        ? `I send ${name} a sealed copy of my account, keeping the passengers anonymous.`
        : `I tell the twelve that ${name} reached home and ask who still needs passage.`
  } else if (bond === "dance") {
    question = witness
      ? "A season ashore, as promised. I’ve moved the desk. Will you come up for a dance?"
      : together
        ? "I found a little house for our season ashore. Will you come see it before I take the key?"
        : "I keep remembering the moment the music stopped and we didn’t. Shall we meet beneath the pears again?"
    reply = witness
      ? `I bring two cups of pear wine upstairs and ask ${name} for a dance.`
      : together
        ? `I ask ${name} to show me the little house before we decide together.`
        : `I invite ${name} back to the Moon Garden for a quiet evening.`
  } else if (bond === "defy") {
    question = together
      ? "We managed a truce. Dare we put our two accounts side by side?"
      : "You called my bluff once. Will you do it again in front of the minister?"
    reply = together
      ? `I meet ${name} with both accounts and look for the first place our stories differ.`
      : `I challenge ${name} to repeat the claim with the minister listening.`
  } else {
    question = captain
      ? "I’ve got a passenger who remembers signing twice. Will you hear her out?"
      : "Someone has changed the date on our oath. Will you help me prove which night it was?"
    reply = captain
      ? `I ask ${name} to introduce me to the passenger who signed twice.`
      : `I ask ${name} to compare the date on our oath with the original tide tables.`
  }
  return {
    name,
    heading,
    seal,
    opening,
    news,
    question,
    reply,
    defer: `I write to ${name} asking for time to think and leave the letter with a trusted courier.`,
  }
}
