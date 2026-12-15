import { isTideComplete, tideView, type TideSave } from "./tideglass"

// A keepsake derived entirely from saved decisions. No additional save format
// or generated prose. Replies are suggestions until the player sends a turn.
export function courtLetter(save: TideSave) {
  if (!isTideComplete(save)) return
  const { ally, archive, evidence, witnessWatch: watch } = tideView(save)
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
  const defer = `I write to ${name} asking for time to think and leave the letter with a trusted courier.`
  if (watch?.decision) {
    const signed = { name, seal, news, defer }
    if (evidence)
      return {
        ...signed,
        heading: "A note with the evidence",
        opening: captain
          ? "Word travels fast on this river. The fishmonger had the whole story before I’d finished my tea."
          : "The clerk’s report was still wet when I read it. The dates make sense if I run the tide clock backwards.",
        question: evidence.question,
        reply: evidence.reply,
      }
    if (watch.decision === "exchange")
      return {
        ...signed,
        heading: captain ? "Back at the wheel" : "Under the great lens",
        opening: captain
          ? "The crew had kept my cup. They’d even left the tea in it. I poured it overboard with full honors."
          : "I turned the great lens on the roof of my old room. Someone has already patched the hole. I miss that star.",
        question:
          bond === "dance"
            ? "I found a house with a crooked floor. Will you help me try a waltz on it?"
            : "There’s a little hesitation in the last stroke of your name. Shall we ask the clerk to sign it again?",
        reply:
          bond === "dance"
            ? `I meet ${name} at the little house and offer my hand for the first waltz.`
            : `I bring the release to ${name} and ask the clerk to write my name in front of us.`,
      }
    if (watch.decision === "rota")
      return {
        ...signed,
        heading: "At the change of watch",
        opening: captain
          ? "I left a bit of orange peel in the hinge. If it’s gone when you arrive, someone has been in before you."
          : "I set the water clock by the stars. The clerk has moved the mark for midnight twice.",
        question:
          bond === "dance"
            ? "The musicians know one very long song. Will you save me the hour between our watches?"
            : "Will you wait for me before you try the second key?",
        reply:
          bond === "dance"
            ? `I wait for ${name} by the stairs as the musicians tune up.`
            : `I ask ${name} to try the second key with me when our watches change.`,
      }
    return {
      ...signed,
      heading: "Two flashes",
      opening: captain
        ? "I’ve watched a thousand boats come in. That answering light didn’t rise with the water. It came from the customs house."
        : "I plotted both flashes. The second came from behind the painted window of the customs house.",
      question: "I’ll keep the lamp burning. Can you see who’s answering me?",
      reply: `I send one light back to ${name} and approach the customs house from the quay.`,
    }
  }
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
    defer,
  }
}
