import { expect, it } from "vitest"
import { suggestedMove } from "@/lib/game/tide-command"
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
      expect(suggestedMove("solve the puzzle", save)).toBeUndefined()
      expect(suggestedMove("lbm", save)).toBeUndefined()
    }
  }
})
