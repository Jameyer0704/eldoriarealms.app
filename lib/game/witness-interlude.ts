import { courtLetter } from "./court-letter"
import type { TideSave } from "./tideglass"

// A pair of marginal notes can be read in either order. Opening one never
// advances the court record or spends a turn.
export function witnessInterlude(save: TideSave) {
  const letter = courtLetter(save)
  if (!letter) return
  const captain = save.moves[0] === "ferry"
  const name = letter.name

  // Parting takes precedence over even a former dance partner.
  if (save.moves[6] === "solo")
    return {
      name,
      line: "“Something ordinary, you said. I’ve sent you two little pieces of my morning.”",
      choices: [
        {
          label: "Unfold the breakfast sketch",
          reply: captain
            ? "“That speck on the bun is a gull at full dive. I had time to draw it or save my breakfast.”"
            : "“I fell asleep over the tide tables. The butter left a perfect little sun on the west coast.”",
        },
        {
          label: "Read the other shore’s weather",
          reply: "“Rain here. There’s a dry square on the step where your letter lay. I sat there until it filled in.”",
        },
      ],
    }
  if (save.moves[2] === "dance")
    return {
      name,
      line: "“I found a way to fit the last bar of our waltz into a letter. Which part shall I play?”",
      choices: [
        {
          label: "Take the lead",
          reply: captain
            ? "“Aye, captain.” Two ink footprints follow yours. “I’ve been waiting all week to call you that.”"
            : "“I counted three beats before you took my hand. After that I lost the knack of arithmetic.”",
        },
        {
          label: "Sit this dance out",
          reply: "“Then slide over on that bench. I’ve brought pears, and the fiddler has been flirting with the baker for an hour.”",
        },
      ],
    }
  if (save.moves[2] === "defy")
    return {
      name,
      line: "“I’ve marked the two places where your account of midnight goes astray. You may appeal over breakfast.”",
      choices: [
        {
          label: "Dispute the hour",
          reply: captain
            ? "“You have the clock on your side. I have the tide. Let’s see which of them gets us home.”"
            : "“The stars agree with you. Most inconsiderate of them. I owe you a pot of tea.”",
        },
        {
          label: "Ask who smiled first",
          reply: "“I did.” The words are crossed through twice. In the margin, in much smaller letters, “I did.”",
        },
      ],
    }
  return {
    name,
    line: "“When the clock stopped I almost took back my oath. There. Your turn to be brave.”",
    choices: [
      {
        label: "Tell the truth",
        reply: captain
          ? "“I was afraid too. I tied the same knot six times so you wouldn’t see my hands shake.”"
          : "“I took off my spectacles so the court would blur. I could still pick you out by the way you stood.”",
      },
      {
        label: "Ask for a small courage",
        reply: "“Here’s mine. I signed the whole of my name.” The last stroke runs off the paper and curls around your thumb.",
      },
    ],
  }
}
