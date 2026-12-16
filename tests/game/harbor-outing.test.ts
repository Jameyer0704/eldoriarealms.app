import { expect, it, vi } from "vitest"
import { outingCode, type OutingAction } from "@/lib/game/harbor-outing"
import {
  courtThreads,
  moveTide,
  readTide,
  tideStart,
  tideSummary,
  type TideSave,
} from "@/lib/game/tideglass"

function advance(save: TideSave, code: string, die = 16) {
  const next = moveTide(save, code, () => die)
  expect(next).toBeDefined()
  const restored = readTide(JSON.parse(JSON.stringify(next)))
  expect(restored).toEqual(next)
  return restored!
}

function visit(save: TideSave, action: OutingAction, die?: number) {
  return advance(save, outingCode(action, save.outing), die)
}

function reject(save: TideSave, ...actions: OutingAction[]) {
  const roll = vi.fn(() => 20)
  const original = JSON.stringify(save)
  for (const action of actions) {
    expect(moveTide(save, outingCode(action, save.outing), roll)).toBeUndefined()
  }
  expect(roll).not.toHaveBeenCalled()
  expect(JSON.stringify(save)).toBe(original)
}

function quay(route: "writ" | "ferry", bond: "dance" | "pact" | "defy") {
  return advance(advance(advance(tideStart(), route), "align"), bond)
}

it("keeps legacy saves playable and resumes the same quest after a walk", () => {
  const legacy = { version: 1, moves: ["writ", "align"], die: 13 }
  const start = readTide(legacy)!
  expect(start).toEqual(legacy)
  const bar = visit(start, "tavern")
  expect(moveTide(bar, "pact", () => 1)).toBeUndefined()
  reject(bar, "tavern", "guard", "spark", "dance")
  const met = visit(bar, "talk")
  reject(met, "talk")
  const tower = visit(visit(met, "quay"), "tower")
  reject(tower, "talk", "duel")
  const story = visit(tower, "story")
  expect(story).toMatchObject(legacy)
  expect(story.outing).toEqual({ revision: 5, at: "story", met: true, danced: false })
  const returned = advance(story, "pact")
  expect(returned.moves).toEqual(["writ", "align", "pact"])
  expect(returned.outing).toEqual(story.outing)
  expect(start).toEqual(legacy)
})

it("rejects stale, future, malformed and unknown commands before rolling", () => {
  const duel = visit(visit(tideStart(), "tavern"), "duel")
  const spark = outingCode("spark", duel.outing)
  const hit = advance(duel, spark, 16)
  const roll = vi.fn(() => 20)
  for (const code of [spark, "@2:guard", "@4:guard", "@3:win", "@:spark", "@3:spark!", "spark"]) {
    expect(moveTide(hit, code, roll)).toBeUndefined()
  }
  expect(roll).not.toHaveBeenCalled()
  for (const die of [0, 21, 2.5, NaN]) {
    expect(moveTide(hit, outingCode("guard", hit.outing), () => die)).toBeUndefined()
  }
  expect(duel.outing?.trial?.foe).toBe(8)
  expect(hit.outing?.trial).toEqual({ foe: 3, light: 4, die: 16, last: "spark" })
})

it("keeps one victory through travel and court and cannot farm the charm", () => {
  const trial = visit(visit(quay("ferry", "pact"), "tavern"), "duel")
  reject(trial, "talk", "duel")
  const guarded = visit(trial, "guard", 14)
  expect(guarded.outing?.trial).toEqual({ foe: 6, light: 5, die: 14, last: "guard" })
  const won = visit(visit(guarded, "spark", 7), "spark", 7)
  expect(won.outing?.trial).toEqual({ foe: 0, light: 4, die: 7, last: "spark" })
  const back = visit(visit(won, "garden"), "tavern")
  reject(back, "duel", "spark", "guard")
  const story = visit(visit(back, "talk"), "story")
  const court = advance(advance(story, "hide"), "court")
  expect(court.outing?.trial).toEqual(won.outing?.trial)
  expect(tideSummary(court)).toContain("Starling charm")
  expect(courtThreads(court).filter((thread) => thread.includes("Starling charm"))).toHaveLength(1)
  reject(court, "tavern", "garden", "duel")
})

it("allows a fresh attempt after loss, clearing unfinished trials on departure", () => {
  const trial = visit(visit(quay("writ", "defy"), "tavern"), "duel")
  const lost = visit(visit(visit(trial, "spark", 6), "spark", 1), "spark", 2)
  expect(lost.outing?.trial).toEqual({ foe: 8, light: 0, die: 2, last: "spark" })
  reject(lost, "guard", "spark")
  const retry = visit(lost, "duel")
  expect(retry.outing?.trial).toEqual(trial.outing?.trial)
  const guard = visit(retry, "guard", 7)
  expect(guard.outing?.trial).toEqual({ foe: 7, light: 4, die: 7, last: "guard" })
  for (const save of [guard, lost]) {
    const story = visit(save, "story")
    expect(story.outing?.trial).toBeUndefined()
    const court = advance(advance(story, "publish"), "court")
    expect(tideSummary(court)).not.toContain("Starling charm")
    expect(courtThreads(court).join(" ")).not.toContain("Starling charm")
  }
})

it.each(["pact", "defy"] as const)(
  "does not turn a %s into courtship on load or by command",
  (bond) => {
    const start = quay("writ", bond)
    const garden = visit(start, "garden")
    reject(garden, "dance", "vow", "voyage")
    expect(
      readTide({ ...garden, outing: { ...garden.outing, danced: true, date: "vow" } }),
    ).toEqual(start)
  },
)

it.each([
  ["ferry", "Ysra Venn", "vow", "blue teacup"],
  ["ferry", "Ysra Venn", "voyage", "cove map"],
  ["writ", "Orren Vale", "vow", "music book"],
  ["writ", "Orren Vale", "voyage", "dawn lens"],
] as const)("requires both dances and remembers %s · %s · %s", (route, ally, date, keepsake) => {
  const start = quay(route, "dance")
  reject(start, "dance", "vow", "voyage")
  const garden = visit(start, "garden")
  reject(garden, "vow", "voyage")
  expect(readTide({ ...garden, outing: { ...garden.outing, date } })).toEqual(garden)
  const danced = visit(garden, "dance")
  reject(danced, "dance")
  expect(readTide({ ...danced, outing: { ...danced.outing, date: "other" } })).toEqual(danced)
  const away = visit(danced, "tower")
  reject(away, "vow", "voyage")
  const promised = visit(visit(away, "garden"), date)
  reject(promised, "dance", "vow", "voyage")
  const court = advance(advance(visit(promised, "story"), "hide"), "court")
  expect(court.outing).toMatchObject({ at: "story", danced: true, date })
  expect(tideSummary(court).toLowerCase()).toContain(keepsake)
  expect(courtThreads(court).join(" ")).toContain(ally + " about the promise")
  expect(readTide({ ...court, outing: promised.outing })?.outing).toBeUndefined()
})

it("discards corrupt outing data without losing the underlying route or die", () => {
  const start = quay("ferry", "pact")
  const trial = visit(visit(start, "tavern"), "duel")
  for (const invalid of [
    { revision: 0 },
    { revision: 1.5 },
    { at: "court" },
    { met: "yes" },
    ...[{ die: 21 }, { foe: -1 }, { light: 6 }, { last: "win" }].map((fields) => ({
      trial: { ...trial.outing?.trial, ...fields },
    })),
  ]) {
    expect(readTide({ ...trial, outing: { ...trial.outing, ...invalid } })).toEqual(start)
  }
})
