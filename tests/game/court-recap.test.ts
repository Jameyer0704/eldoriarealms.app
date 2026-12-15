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
