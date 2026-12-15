import { expect, it } from "vitest"
import { toCampaignCard } from "@/lib/game/campaign-library"
import { courtLetter } from "@/lib/game/court-letter"
import { crossings } from "@/lib/game/court-crossing"
import { beginCourt, readCourtRecord } from "@/lib/game/court-record"
import {
  advanceCourt,
  courtGuidance,
  recoverCourt,
  savedPostscript,
} from "@/lib/game/court-postscript"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { readTide } from "@/lib/game/tideglass"
import { voyageJournal } from "@/lib/game/voyage-journal"

const save = readTide({ version: 1, moves: ["writ", "align", "dance", "hide", "court"], die: 8 })!
const blank = beginCourt(save)
const letter = courtLetter(save)!
const memory = {
  ...createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }),
  starterScenarioId: "sunken-court",
  tideglass: save,
}

it.each(crossings)(
  "reopens every $id stage from the record alone and agrees with older logs",
  (option) => {
    let record = blank
    const log: { event_type: string; player_id: string; message: string }[] = []
    function confirm(text: string) {
      const expected = advanceCourt(save, record, text)
      log.push({ event_type: "player_action", player_id: "id", message: "**Sable:** " + text })
      expect(recoverCourt(save, log, "id", "Sable")).toEqual(record)
      log.push({ event_type: "narration", player_id: "id", message: "A new tide." })
      expect(recoverCourt(save, log, "id", "Sable")).toEqual(expected)
      const saved = JSON.parse(JSON.stringify({ ...memory, courtRecord: expected }))
      record = parseStoryMemory(saved)!.courtRecord!
      expect(record).toEqual(expected)
      expect(advanceCourt(save, record, text)).toEqual(record)
      return savedPostscript(save, record)!
    }
    expect(confirm(letter.defer).deferred).toBe(true)
    const clue = confirm(letter.reply)
    const scene = confirm(clue.draft)
    expect(scene.crossing?.lead).toContain("fifth note")
    const held = confirm(option.draft)
    expect(courtGuidance(held, "Continue.")).toContain(option.item + " held")
    expect(confirm("I walk away.").crossing?.route?.id).toBe(option.id)
    const spent = confirm(option.spend)
    expect(spent.returnLetter?.reply).toContain("three beats")
    expect(voyageJournal(save, spent).outcomes).toContain(option.ending)
    const answered = confirm(spent.returnLetter!.draft)
    expect(answered.returnLetter?.answered).toBe(true)
    expect(courtGuidance(answered, "Continue.")).toContain(option.item + " spent")
    for (let i = 0; i < 500; i++) record = advanceCourt(save, record, "An unrelated free turn.")
    expect(savedPostscript(save, record)).toEqual(answered)
    expect(Object.keys(record).sort()).toEqual(["route", "stage", "version", "voyage"])
  },
)
it.each([
  null,
  { ...blank, version: 2 },
  { ...blank, stage: "other" },
  { ...blank, stage: "held" },
  { ...blank, stage: "clock", route: "stairs" },
  { ...blank, stage: "spent", route: "other" },
  { ...blank, stage: "answered", route: "ferry", voyage: "ferry" },
])("rejects malformed or mismatched progress %#", (raw) => {
  expect(parseStoryMemory({ ...memory, courtRecord: raw })?.courtRecord).toBeUndefined()
})
it("drops extraneous fields and never reconstructs a missing legacy choice from a summary", () => {
  expect(readCourtRecord({ ...blank, message: "private", name: "old" }, save)).toEqual(blank)
  expect(readCourtRecord(blank, { version: 1, moves: [] })).toBeUndefined()
  expect(
    parseStoryMemory({ ...memory, starterScenarioId: "other", courtRecord: blank })?.courtRecord,
  ).toBeUndefined()
  expect(recoverCourt(save, [], "m", "Mira")).toEqual(blank)
  expect(
    recoverCourt(
      save,
      [{ event_type: "narration", message: crossings[0].draft, player_id: "m" }],
      "m",
      "Mira",
    ),
  ).toEqual(blank)
})

const cardInput = {
  sessionId: "fixture",
  name: "Test",
  status: "paused" as const,
  ownerUserId: "owner",
  viewerUserId: "owner",
  characterName: "Sable",
  location: "The Sunken Court",
  portraitUrl: null,
  portraitAssetKey: null,
  scenarioLabel: null,
  turnCount: 0,
  lastPlayedAt: null,
  nowMs: 0,
}

it.each(crossings)(
  "shows the next $id goal on the owner's shelf with and without chat",
  (route) => {
    const saved = {
      ...memory,
      playerNotes: "PRIVATE_MARGIN",
      courtRecord: { ...blank, stage: "held", route: route.id },
    }
    const card = toCampaignCard({ ...cardInput, memory: saved })
    expect(card.prologueLabel).toContain("In progress")
    expect(card.lastPlayedLabel).toBe("Saved at court")
    expect(card.voyageLead).toContain(route.item)
    expect(JSON.stringify(card)).not.toContain("PRIVATE_MARGIN")
    const ready = toCampaignCard({ ...cardInput, turnCount: 100, memory: saved })
    expect(ready.voyageLead).toBe(card.voyageLead)
    expect(ready.prologueLabel).toBeUndefined()
    expect(
      toCampaignCard({ ...cardInput, viewerUserId: "other", turnCount: 3, memory: saved })
        .voyageLead,
    ).toBeUndefined()
    expect(
      toCampaignCard({ ...cardInput, maxPlayers: 2, turnCount: 3, memory: saved }).voyageLead,
    ).toBeUndefined()
    saved.courtRecord.stage = "spent"
    const spent = toCampaignCard({ ...cardInput, memory: saved })
    expect(spent.prologueLabel).toContain("Complete")
    expect(spent.voyageLead).toContain("morning letter")
    saved.courtRecord.stage = "answered"
    expect(toCampaignCard({ ...cardInput, memory: saved }).voyageLead).not.toContain(
      "morning letter",
    )
  },
)

it("carries a deferred invitation without pressuring the companion or losing the way back", () => {
  const later = advanceCourt(save, blank, letter.defer)
  const note = savedPostscript(save, later)
  expect(courtGuidance(note, "I wait.")).toContain("agreed to wait")
  expect(courtGuidance(note, letter.reply)).toContain("returning to the open invitation")
  expect(
    toCampaignCard({ ...cardInput, memory: { ...memory, courtRecord: later } }).voyageLead,
  ).toContain("when you’re ready")
})
