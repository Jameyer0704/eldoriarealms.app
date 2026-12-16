import { expect, it } from "vitest"
import { starlingVerse } from "@/components/game/starling-song"
import { readTide, tideStart, type TideSave } from "@/lib/game/tideglass"

const winner = {
  at: "tavern",
  revision: 9,
  met: true,
  danced: false,
  trial: { foe: 0, light: 4, die: 16, last: "spark" },
} as const

it("only sings in the tavern after a win and never picks a companion before the first decision", () => {
  const opening = tideStart()
  expect(starlingVerse(opening)).toBeUndefined()
  expect(starlingVerse({ ...opening, outing: { ...winner, at: "garden" } })).toBeUndefined()
  for (const light of [0, 3])
    expect(
      starlingVerse({
        ...opening,
        outing: { ...winner, trial: { ...winner.trial, foe: 4, light } },
      }),
    ).toBeUndefined()
  expect(starlingVerse({ ...opening, outing: winner })).toContain(
    "Ysra to free the twelve or trust Orren",
  )
})

it.each([
  ["ferry", "vow", "blue teacup"],
  ["writ", "vow", "seventh step"],
  ["ferry", "voyage", "secret cove"],
  ["writ", "voyage", "dawn lens"],
] as const)(
  "remembers %s and %s, only suggesting the petition with proof",
  (side, date, detail) => {
    for (const die of [1, 20]) {
      const save = readTide({
        version: 1,
        moves: [side, "align", "dance"],
        die,
        outing: { ...winner, danced: true, date },
      })!
      const before = JSON.stringify(save)
      const hint = starlingVerse(save)
      expect(hint).toContain(detail)
      expect(hint).toContain(die === 1 ? "Hide the proof" : "Sign the joint petition")
      expect(JSON.stringify(save)).toBe(before)
    }
  },
)

it("names the next available invitation without assuming romance", () => {
  const save: TideSave = { version: 1, moves: ["writ", "trade", "pact"], outing: winner }
  expect(starlingVerse(save)).not.toContain("Moon Garden")
  const date: TideSave = { ...save, moves: ["writ", "trade", "dance"] }
  expect(starlingVerse(date)).toContain("take the offered hand")
  expect(starlingVerse({ ...date, outing: { ...winner, danced: true } })).toContain("tell Orren")
})
