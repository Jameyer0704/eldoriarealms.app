// Replaying a visit is local reading. Only a submitted question enters the story.
const visits = {
  pier: {
    time: "First catch",
    scene:
      "Six names shine on the posts. The old toll bowl still sits upside down by the gangplank. Something scratches beneath it.",
    action: "Lift the toll bowl",
    reveal:
      "A shore crab scuttles out with a blue ribbon in its claws. Behind it, six brass tokens bear the names of six boats.",
    speaker: "Tavia Senn",
    line: "They take turns offering a free passage. Draw a name. You could be halfway to the islands by lunch.",
    question: "I draw a brass token at the free pier and ask Tavia where my boat is bound.",
  },
  loft: {
    time: "First snow",
    scene:
      "The last appeal is over. In the net loft a new deckhand waits outside the curtain. Tavia slips you a blank strip of paper.",
    action: "Press the paper to the window",
    reveal:
      "Six seals bloom in the frost, each a different grain of wood. Under them is a seventh circle, still clear.",
    speaker: "Tavia Senn",
    line: "Six deeds returned, and we kept every name out of the register. She’s come to ask if we can do it for a seventh.",
    question:
      "I draw the curtain in the net loft and ask the deckhand what happened to the seventh deed.",
  },
  reef: {
    time: "Dawn watch",
    scene:
      "The fog lantern hums above the reef. A fishing boat follows its light into the cove. A watchman is already on the garden steps.",
    action: "Look through the lantern glass",
    reveal:
      "The light splits into a hundred fine lines. One runs straight from the watchman’s chart to the pear tree.",
    speaker: "Tavia Senn",
    line: "That’s the third boat we brought in tonight. He wants a name for the landing. I’ve given him three, all different.",
    question: "I join Tavia on the singing reef and ask which name the watchman put on his chart.",
  },
  roost: {
    time: "Last crossing",
    scene:
      "The pear tree stays dark. Two notes drift up to the pilots’ roost. Out in the fog, a second boat rings a bell instead.",
    action: "Answer with the two notes",
    reveal:
      "One hull slips under the branches. The other keeps circling offshore. Tavia uncoils a long line and holds one end out to you.",
    speaker: "Tavia Senn",
    line: "They don’t know the call. If we row out, we can lead them to the public quay and keep this landing ours.",
    question:
      "I take Tavia’s line at the pilots’ roost and offer to guide the lost boat to the public quay.",
  },
} as const

export function finchVisit(route: "stairs" | "ferry", path: "town" | "bond") {
  const place =
    route === "stairs" ? (path === "town" ? "pier" : "loft") : path === "town" ? "reef" : "roost"
  return { place, ...visits[place] }
}

export type FinchVisit = ReturnType<typeof finchVisit>
