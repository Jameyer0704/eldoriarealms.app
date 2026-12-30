import { expect, it } from "vitest"
import { suggestedMove, harborVisit, outingCommand, archiveCommand } from "@/lib/game/tide-command"
import { readTide, tideStart, tideView, type TideAction } from "@/lib/game/tideglass"

function after(...moves: TideAction[]) {
  const save = readTide({ version: 1, moves, die: moves.includes("align") ? 17 : undefined })
  if (!save) throw Error("Bad command fixture")
  return save
}
const start = tideStart()
const lens = after("ferry")
const ysra = after("ferry", "align")
const orren = after("writ", "trade")
const proof = after("ferry", "align", "pact")
const epilogue = after("ferry", "align", "dance", "hide")

it.each([
  ["I cast off with Ysra", start, "ferry"],
  ["Give the book to Orren!", start, "writ"],
  ["I want to align the lens", lens, "align"],
  ["  I’d like to  ask Ysra  for a dance.  ", ysra, "dance"],
  ["dance with Orren Vale", orren, "dance"],
  ["ask Orren for a dance", orren, "dance"],
  ["swear a pact", ysra, "pact"],
  ["Swear a witness pact with Orren", orren, "pact"],
  ["Take Orren Vale's side", ysra, "defy"],
  ["hide the proof", proof, "hide"],
  ["sign the petition", proof, "restore"],
  ["follow the bell", epilogue, "bell"],
] as const)("previews %s with the actual stakes and no state change", (text, save, id) => {
  const before = JSON.stringify(save)
  const match = suggestedMove(text, save)
  expect(match?.id).toBe(id)
  expect(match).toEqual(tideView(save).choices.find((choice) => choice.id === id))
  expect(JSON.stringify(save)).toBe(before)
})

it.each([
  ["I won't cast off with Ysra", start],
  ["don't give the book to Orren", start],
  ["Cast off with Ysra?", start],
  ["I think I should cast off with Ysra", start],
  ["Cast off with Ysra or give the book to Orren", start],
  ["give the book to Ysra", start],
  ["ferry", start],
  ["follow the bell", start],
  ["offer the seal of the ninth bell", lens],
  ["ask orren for a dance", ysra],
  ["swear a pact with Ysra", orren],
  ["ask Ysra for a dance, not Orren", ysra],
  ["sign the petition", after("ferry", "align", "defy")],
  ["hide the proof", epilogue],
  ["enter the sunken court", after("ferry", "align", "dance", "hide", "court")],
] as const)("declines %s outside an unambiguous current choice", (text, save) => {
  expect(suggestedMove(text, save)).toBeUndefined()
})

it("numbers only the replies offered by the current speaker", () => {
  expect(suggestedMove("1", start, "writ")?.id).toBe("writ")
  expect(suggestedMove("2", start, "writ")).toBeUndefined()
  expect(suggestedMove("sail with Ysra", start, "writ")).toBeUndefined()
  expect(suggestedMove("give the register to Orren", start, "writ")?.id).toBe("writ")
})

it("does not preview a story choice during an outing", () => {
  expect(
    suggestedMove("follow the bell", {
      ...epilogue,
      outing: { at: "garden", met: false, danced: false, revision: 1 },
    }),
  ).toBeUndefined()
})

it("accepts each displayed choice verbatim through the archive, without guessing a seal order", () => {
  const path: TideAction[] = [
    "ferry",
    "align",
    "pact",
    "hide",
    "bell",
    "melt",
    "share",
    "break",
    "archive",
    "lbm",
    "witness",
    "loft",
  ]
  for (let step = 0; step <= path.length; step++) {
    const save = after(...path.slice(0, step))
    for (const option of tideView(save).choices) {
      expect(suggestedMove(option.label, save)).toEqual(option)
    }
    if (step === 9) {
      expect(suggestedMove("choose 1", save)).toBeUndefined()
      expect(suggestedMove("solve the puzzle", save)).toBeUndefined()
      expect(suggestedMove("lbm", save)).toBeUndefined()
    }
  }
})

it("matches only the current map speakers, travel prompt and choice numbers", () => {
  expect(harborVisit("Talk to Ysra Venn", start)).toBe("ysra")
  expect(harborVisit("talk to Ysra", lens)).toBeUndefined()
  expect(harborVisit("speak with Orren Vale", lens)).toBe("orren")
  expect(harborVisit("Travel to Tide Observatory", start)).toBe("travel")
  expect(harborVisit("Travel to Moon Garden", lens)).toBe("travel")
  expect(harborVisit("Travel to Harbor Docks", ysra)).toBe("travel")
  expect(harborVisit("Talk to Mara", proof)).toBe("mara")
  expect(harborVisit("Don't talk to Mara", proof)).toBeUndefined()
  expect(suggestedMove("choose 2", start)?.id).toBe("writ")
  expect(suggestedMove("3", start)).toBeUndefined()
})

it("matches duel, return, dance and promise labels in their actual contexts", () => {
  const outing = { revision: 1, at: "tavern" as const, met: true, danced: false }
  const trial = { light: 4, foe: 8, die: 0, last: "duel" as const }
  const duel = { ...start, outing: { ...outing, trial } }
  expect(outingCommand("raise a ward", duel)).toBe("guard")
  expect(outingCommand("cast spark", duel)).toBe("spark")
  expect(outingCommand("Back to Harbor Docks", duel)).toBe("story")
  expect(outingCommand("go to the garden", duel)).toBeUndefined()
  expect(outingCommand("visit the bar, The Lantern & Lark", start)).toBe("tavern")
  expect(outingCommand("Relight the lantern", { ...start, outing: { ...outing, trial: { ...trial, light: 0 } } })).toBe("duel")
  expect(outingCommand("Follow the starling to Moon Garden", { ...start, outing: { ...outing, trial: { ...trial, foe: 0 } } })).toBe("garden")
  const dance = { ...after("ferry", "align", "dance"), outing: { ...outing, at: "garden" as const } }
  const invite = "Meet Ysra Venn for a second dance in Moon Garden"
  expect(outingCommand(invite, after("ferry", "align", "dance"))).toBe("garden")
  expect(outingCommand(invite, after("ferry", "align", "pact"))).toBeUndefined()
  expect(outingCommand("Take the offered hand", dance)).toBe("dance")
  expect(outingCommand("Save me a seat on shore", dance)).toBeUndefined()
  const date = { ...dance, outing: { ...dance.outing, danced: true } }
  expect(outingCommand("Save me a seat on shore", date)).toBe("vow")
  expect(outingCommand("Teach me your secret crossing", date)).toBe("voyage")
  expect(outingCommand("choose 2", date)).toBe("voyage")
})

it("toggles seals and undo without guessing the solution or pressing too early", () => {
  expect(archiveCommand("Lantern seal", "")).toEqual({ order: "l" })
  expect(archiveCommand("Bell", "l")).toEqual({ order: "lb" })
  expect(archiveCommand("Lantern", "lb")).toEqual({ order: "b" })
  expect(archiveCommand("Undo", "lb")).toEqual({ order: "l" })
  expect(archiveCommand("Press the seals", "lb")).toBeUndefined()
  expect(archiveCommand("Press the seals", "lbm")).toEqual({ press: "lbm" })
})
