import { expect, it } from "vitest"
import { courtRecap } from "@/lib/game/court-recap"
import { beginCourt, type CourtRecord } from "@/lib/game/court-record"
import { savedPostscript } from "@/lib/game/court-postscript"
import { readTide } from "@/lib/game/tideglass"
import { buildStorybook } from "@/lib/game/storybook-reader"
const save = readTide({ version: 1, moves: ["ferry", "align", "pact", "hide", "court"], die: 9 })!
const read = (record: CourtRecord) => courtRecap(savedPostscript(save, record))
it("records only reached beats and removes outcomes on rewind", () => {
  const base = beginCourt(save)
  expect(read(base)).toEqual([])
  expect(read({ version: 1, voyage: base.voyage, stage: "deferred" })).toHaveLength(1)
  const spent = { ...base, stage: "spent", route: "stairs" } as const
  const active = { ...spent, finch: { path: "bond", delivered: false } } as const
  expect(read(spent).at(-1)?.title).toBe("Next morning")
  expect(read(active).at(-1)?.prose).toContain("Six warm seals")
  expect(JSON.stringify(read(active))).not.toContain("The net loft fills")
  const done = read({ ...spent, finch: { path: "bond", delivered: true } })
  expect(done.at(-1)?.prose).toContain("The net loft fills")
  expect(read(active)).not.toEqual(done)
})
it("keeps the reader insert separate from transcript, drafts, unchosen endings and notes", () => {
  const record = {
    ...beginCourt(save),
    stage: "answered",
    route: "ferry",
    finch: { path: "town", delivered: true },
  } as const
  const note = savedPostscript(save, record)!
  const annotated = { ...note, privateNotes: "PRIVATE NOTE" }
  const text = JSON.stringify(courtRecap(annotated))
  expect(text).not.toContain(note.draft)
  expect(text).toContain("The singing reef")
  expect(text).not.toMatch(/PRIVATE|pilots’ roost|six berths/)
  expect(buildStorybook({ title: "Empty", messages: [] })).toMatchObject({
    chapters: [],
    wordCount: 0,
  })
})

it("opens with the four confirmed choices even before a player answers a court letter", () => {
  const pages = courtRecap(undefined, save)
  expect(pages.map((page) => page.byline)).toEqual([
    "Lantern Quay",
    "Tide Observatory",
    "Moon Garden",
    "Lantern Quay",
  ])
  expect(pages[0].title).toBe("Tideglass · Dusk")
  expect(pages[0].prose).toContain("You slipped the tide register to Ysra")
  expect(pages[1].prose).toContain("9 + 4 = 13")
  expect(pages.at(-1)?.prose).toContain("sealed lantern")
  const note = savedPostscript(save, { version: 1, voyage: beginCourt(save).voyage, stage: "deferred" })
  expect(courtRecap(note, save).slice(0, 4)).toEqual(pages)
  expect(courtRecap(note, save).at(-1)?.title).toEqual(note?.heading)
  expect(courtRecap(undefined, readTide({ version: 1, moves: ["ferry"] }))).toEqual([])
})

it("keeps the alternate keeper and longer voyage in order without inventing a roll", () => {
  const voyage = readTide({
    version: 1,
    moves: ["writ", "trade", "pact", "restore", "bell", "dive", "solo", "pay", "court"],
    diveDie: 17,
  })
  expect(voyage).toBeDefined()
  const pages = courtRecap(undefined, voyage)
  expect(pages).toHaveLength(8)
  expect(pages[0].prose).toContain("Orren the register")
  expect(pages[1].prose).toContain("Seal of the Ninth Bell")
  expect(pages[1].prose).not.toContain("rolled")
  expect(pages[4].title).toContain("The Bell Below")
  expect(JSON.stringify(pages)).not.toMatch(/Salt Archive|Glass Finch/)
})
