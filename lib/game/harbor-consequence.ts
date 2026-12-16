type HarborConsequence = {
  place: string
  change: string
  invitation: string
  prompt: string
}

export function harborConsequence(
  path: "town" | "bond",
  choice: "listen" | "trade",
): HarborConsequence {
  if (path === "town") {
    if (choice === "listen") {
      return {
        place: "The lowest tide stair",
        change:
          "The smallest of the six lights now hangs over the steps. Beneath it the dockhand holds a skiff steady. “Mum says you can take the other oar.”",
        invitation: "Row out to her mother",
        prompt:
          "I take the other oar. As we pull alongside her mother’s boat, I ask which of the six boats her daughter had inked first.",
      }
    }
    return {
      place: "The nameless berth",
      change:
        "The clerk has scrubbed the name column off the slate. Under the white lantern, a ferry pilot in a salt-stiff coat waits to board as a passenger.",
      invitation: "Sit beside the pilot",
      prompt:
        "I take the bench beside the pilot and ask what it feels like to leave the crossing in someone else’s hands.",
    }
  }

  if (choice === "listen") {
    return {
      place: "The far mirror",
      change:
        "Edda has turned the mirror toward the workshop. The second finch is a shadow on Tavia’s palm. She holds out her other hand, waiting.",
      invitation: "Offer Tavia your hand",
      prompt:
        "I rest my hand in Tavia’s and ask her to tilt the glass until the two finches share a wing.",
    }
  }
  return {
    place: "The room above the arcade",
    change:
      "The stair door stands open. A silver-haired woman sets your cups beside the kettle. “Ask Edda who kept the tea hot when the stove went under.”",
    invitation: "Hear both sides over tea",
    prompt:
      "I pull up a stool between Edda and the keeper of the kettle. I ask them each to tell me how they brewed tea that night.",
  }
}
