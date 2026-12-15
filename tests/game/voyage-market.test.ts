import { expect, it } from "vitest"
import { beginCourt, readCourtRecord, type CourtRecord } from "@/lib/game/court-record"
import { savedPostscript } from "@/lib/game/court-postscript"
import { readTide, tideStart } from "@/lib/game/tideglass"
import { voyageJournal } from "@/lib/game/voyage-journal"

const save = readTide({ version: 1, moves: ["ferry", "align", "pact", "hide", "court"], die: 8 })!
const record: CourtRecord = { ...beginCourt(save), stage: "answered", route: "stairs" }

it.each([
  ["town", "The tide-stairs night market", "the free pier"],
  ["bond", "The lantern-glass arcade", "the net loft"],
] as const)("invites the %s player to the right market after delivery", (path, place, landmark) => {
  const confirmed = readCourtRecord({ ...record, finch: { path, delivered: true } }, save)!
  const note = savedPostscript(save, confirmed)
  const journal = voyageJournal(save, note)
  expect(journal.goal).toContain(landmark)
  expect(journal.market).toBe(place)
  expect(journal.places).not.toContain(place)
  expect(voyageJournal(tideStart(), note).market).toBeUndefined()
  expect(voyageJournal(save, savedPostscript(save, {
    ...record, finch: { path, delivered: false },
  })).market).toBeUndefined()
})

it("leaves a legacy letter as the lead while offering the confirmed side visit", () => {
  expect(voyageJournal(save, savedPostscript(save, record)).market).toBeUndefined()
  const note = savedPostscript(save, {
    ...record, stage: "spent", route: "ferry", finch: { path: "bond", delivered: true },
  })
  const journal = voyageJournal(save, note)
  expect(journal.goal).toContain("letter")
  expect(journal.market).toBe("The lantern-glass arcade")
})
