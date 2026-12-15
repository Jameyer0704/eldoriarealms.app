import { describe, expect, it } from "vitest"
import { courtLetter } from "@/lib/game/court-letter"
import { courtArrival } from "@/lib/game/court-arrival"
import {
  courtThreads,
  moveTide,
  readTide,
  tideStart,
  tideSummary,
  tideView,
} from "@/lib/game/tideglass"
import { voyageJournal } from "@/lib/game/voyage-journal"

function hearing(side = "ferry", bond = "dance", impression = "lbm") {
  return [side, "align", bond, "hide", "bell", "melt", "share", "break", "archive", impression]
}

function replay(path: string[]) {
  const save = path.reduce((previous, id) => {
    const next = moveTide(previous, id, () => 12)
    if (!next) throw Error("Rejected " + id)
    return next
  }, tideStart())
  const restored = readTide(JSON.parse(JSON.stringify(save)))
  expect(restored).toEqual(save)
  return restored!
}

describe("The Witness Watch", () => {
  it.each(["mirror", "shelter"])("does not unlock the room after %s", (decision) => {
    const save = replay([...hearing(), decision])
    expect(tideView(save).choices.map((c) => c.id)).toEqual(["court"])
    expect(readTide({ ...save, moves: [...save.moves, "loft"] })).toBeUndefined()
  })
  it("honors the old direct ending even with a writ in hand", () => {
    const save = replay([...hearing(), "witness", "court"])
    expect(tideView(save).choices).toEqual([])
    expect(courtThreads(save)[0]).toContain("stairs")
    expect(courtLetter(save)?.question).toContain("moved the desk")
    expect(readTide({ ...save, moves: [...save.moves, "loft"] })).toBeUndefined()
  })
  it.each([
    ["ferry", "Ysra Venn", "Lantern Quay", "wheel"],
    ["writ", "Orren Vale", "Tide Observatory", "lens"],
  ])("exchanges the writ once and returns %s to work", (side, name, place, heading) => {
    const save = replay([...hearing(side), "witness", "loft", "exchange", "court"])
    const journal = voyageJournal(save)
    expect(journal.chapters.at(-1)).toMatchObject({ name: "The Witness Watch", complete: true })
    expect(journal.people[0].whereabouts).toBe(place + " · Partners")
    expect(journal.goal).toContain("handwriting")
    expect(tideSummary(save)).toContain("releases " + name)
    expect(tideSummary(save)).not.toContain("Kept the mirror writ")
    expect(courtThreads(save).join(" ")).not.toMatch(/mirror writ|stairs/)
    expect(courtArrival(save)?.cue).toContain(name + " is free")
    expect(courtLetter(save)?.heading).toContain(heading)
    expect(courtLetter(save)?.question).toContain("waltz")
  })
  it("can keep the writ and take the first watch after a truce", () => {
    const save = replay([...hearing("writ", "defy"), "witness", "loft", "rota", "court"])
    expect(voyageJournal(save).people[0].whereabouts).toContain(
      "Off duty at Lantern Quay · Reconciled",
    )
    expect(courtThreads(save)[0]).toContain("signatures")
    expect(courtThreads(save).join(" ")).toContain("mirror writ")
    expect(courtLetter(save)?.question).toContain("second key")
    expect(courtLetter(save)?.opening).toContain("water clock")
    expect(JSON.stringify(courtLetter(save))).not.toMatch(/waltz|dance|musicians/)
  })
  it("requires a real impression to exchange, even after reopening", () => {
    const save = replay([...hearing("ferry", "pact", "lmb"), "witness", "loft"])
    expect(tideView(save).choices.map((c) => c.id)).toEqual(["rota", "signal"])
    expect(readTide({ ...save, moves: [...save.moves, "exchange"] })).toBeUndefined()
    expect(moveTide(save, "court", () => 1)).toBeUndefined()
    const done = replay([...save.moves, "signal", "court"])
    expect(voyageJournal(done).people[0].whereabouts).toBe("Witness chambers · Oathkeepers")
    expect(courtLetter(done)?.heading).toBe("Two flashes")
    expect(courtArrival(done)?.fallback).toContain("empty customs house")
    expect(courtThreads(done)[0]).toContain("customs house")
    expect(tideView(done).writKept).toBe(false)
  })
})
