import { expect, it } from "vitest"
import { crossings } from "@/lib/game/court-crossing"
import { savedPostscript } from "@/lib/game/court-postscript"
import { beginCourt } from "@/lib/game/court-record"
import { keepsakeHint } from "@/lib/game/keepsake-hint"
import { readTide } from "@/lib/game/tideglass"

const save = readTide({
  version: 1,
  moves: ["ferry", "align", "pact", "hide", "court"],
  die: 9,
})!
const { version, voyage } = beginCourt(save)

it("does not show a reward before the crossing is confirmed", () => {
  expect(keepsakeHint(undefined)).toBeUndefined()
  expect(keepsakeHint(savedPostscript(save, { version, voyage, stage: "clock" }))).toBeUndefined()
})

it.each(crossings)("guides the player through spending the $item once", (route) => {
  const hint = (stage: "held" | "spent" | "answered") =>
    keepsakeHint(savedPostscript(save, { version, voyage, stage, route: route.id }))!
  const held = hint("held")
  expect(held.title).toBe(route.item + " · In hand")
  expect(held.effect).toBe(route.effect)
  expect(held.guidance).toContain("Postscript from Ysra Venn")
  expect(held.guidance).toContain(route.use)
  expect(held.guidance).toContain("unchanged")
  expect(held.guidance).toContain("when the narrator replies")

  const spent = hint("spent")
  expect(spent.title).toBe(route.item + " · Spent")
  expect(spent.location).toBe(route.after)
  expect(spent.effect).toBe(route.ending)
  expect(spent.guidance).not.toContain(route.use)
  expect(spent.guidance).toContain("Draft a personal reply")
  expect(hint("answered")).toEqual({ ...spent, guidance: undefined })
})
