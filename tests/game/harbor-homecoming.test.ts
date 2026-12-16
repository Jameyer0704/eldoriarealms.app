import { expect, it, vi } from "vitest"
import { crossings } from "@/lib/game/court-crossing"
import { courtLetter } from "@/lib/game/court-letter"
import {
  advanceCourt,
  courtGuidance,
  recoverCourt,
  savedPostscript,
} from "@/lib/game/court-postscript"
import { voyageJournal } from "@/lib/game/voyage-journal"
import { beginCourt, readCourtRecord, type CourtRecord } from "@/lib/game/court-record"
import { formatPlayerActionMessage } from "@/lib/game/events"
import { harborConsequence } from "@/lib/game/harbor-consequence"
import { harborDraft } from "@/lib/game/harbor-draft"
import type { FinchPath } from "@/lib/game/night-market"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { readTide } from "@/lib/game/tideglass"

const save = readTide({ version: 1, moves: ["writ", "align", "dance", "hide", "court"], die: 8 })!
const memory = {
  ...createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }),
  starterScenarioId: "sunken-court",
  tideglass: save,
}
const action = (text: string) => ({
  event_type: "player_action",
  player_id: "owner",
  message: formatPlayerActionMessage("Sable", text),
})
const reply = { event_type: "narration", player_id: "owner", message: "The tide turns." }
const replay = (events: Parameters<typeof recoverCourt>[1]) =>
  recoverCourt(save, events, "owner", "Sable")

function delivery(path: FinchPath, answered: boolean) {
  const crossing = crossings[path === "town" ? 0 : 1]
  const log: ReturnType<typeof action>[] = []
  let record = beginCourt(save)
  function confirm(text: string) {
    log.push(action(text), reply)
    record = advanceCourt(save, record, text)
  }
  confirm(courtLetter(save)!.reply)
  confirm(savedPostscript(save, record)!.draft)
  confirm(crossing.draft)
  confirm(crossing.spend)
  if (answered) confirm(savedPostscript(save, record)!.returnLetter!.draft)
  const beforeChoice = record
  const option = savedPostscript(save, record)!.finch!.options.find((row) => row.id === path)!
  confirm(option.draft)
  const beforeDelivery = record
  confirm(option.finish)
  return { beforeChoice, beforeDelivery, delivered: record, log }
}

it.each([
  ["town", "listen", "The lowest tide stair"],
  ["town", "trade", "The nameless berth"],
  ["bond", "listen", "The far mirror"],
  ["bond", "trade", "The room above the arcade"],
] as const)("confirms %s / %s once and reopens at %s without chat", (path, choice, place) => {
  const { beforeChoice, beforeDelivery, delivered, log } = delivery(path, choice === "trade")
  const draft = harborDraft(path, choice)
  const other = harborDraft(path, choice === "listen" ? "trade" : "listen")
  const wrongPath = harborDraft(path === "town" ? "bond" : "town", choice)
  const result = harborConsequence(path, choice)
  expect(result.place).toBe(place)
  for (const earlier of [beforeChoice, beforeDelivery, delivered]) {
    expect(savedPostscript(save, earlier)?.finch?.homecoming).toBeUndefined()
    if (earlier !== delivered) expect(advanceCourt(save, earlier, draft)).toStrictEqual(earlier)
  }
  expect(delivered.finch).toStrictEqual({ path, delivered: true })
  for (const text of [wrongPath, draft + " Later.", result.prompt, result.change]) {
    expect(advanceCourt(save, delivered, text)).toStrictEqual(delivered)
  }
  // Neither an optimistic echo nor another player's narration confirms a signal.
  const pending = [...log, action(draft)]
  expect(replay(pending)).toStrictEqual(delivered)
  expect(replay([...pending, { ...reply, message: " " }])).toStrictEqual(delivered)
  expect(replay([...pending, { ...reply, player_id: "other" }])).toStrictEqual(delivered)
  expect(replay([...log, { ...action(draft), player_id: "other" }, reply])).toStrictEqual(delivered)
  expect(replay([...log, { ...reply, message: draft }])).toStrictEqual(delivered)

  const expected = { ...delivered, finch: { path, delivered: true, signal: choice } }
  const confirmed = advanceCourt(save, delivered, draft)
  expect(confirmed).toStrictEqual(expected)
  expect(replay([...pending, reply, action(other), reply])).toStrictEqual(expected)
  expect(delivered.finch).toStrictEqual({ path, delivered: true })
  const stored = JSON.stringify({ ...memory, courtRecord: confirmed })
  expect(stored).not.toContain(draft)
  expect(stored).not.toContain(result.prompt)
  const reopened = parseStoryMemory(JSON.parse(stored))!.courtRecord!
  expect(reopened).toStrictEqual(expected)

  // Only the signal is saved. Reading its invitation cannot spend, grant or send a turn.
  const send = vi.fn()
  vi.stubGlobal("fetch", send)
  try {
    const original = savedPostscript(save, delivered)!
    const note = savedPostscript(save, reopened)!
    expect(note.finch?.homecoming).toStrictEqual(result)
    expect(courtGuidance(original, draft)).toContain(result.change)
    expect(courtGuidance(original, draft + " Later.")).not.toContain(result.change)
    expect(courtGuidance(note, other)).toContain(result.change)
    expect(voyageJournal(save, original).places).not.toContain(place)
    const voyage = voyageJournal(save, note)
    expect(voyage.places).toContain(place)
    expect(voyage.goal).toContain(result.invitation)
    expect(voyage.outcomes).toContain(result.change)
    expect(voyage.market).toBeUndefined()
    expect(note.finch?.visit).toStrictEqual(original.finch?.visit)
    expect(note.crossing).toStrictEqual(original.crossing)
    expect(note.returnLetter).toStrictEqual(original.returnLetter)
    expect(reopened).toStrictEqual(expected)
    expect(send).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
  for (const text of [draft, other, wrongPath, result.prompt, "An unrelated turn."]) {
    expect(advanceCourt(save, reopened, text)).toStrictEqual(expected)
  }
  if (reopened.stage === "spent") {
    const late = advanceCourt(save, reopened, savedPostscript(save, reopened)!.returnLetter!.draft)
    expect(late.stage).toBe("answered")
    expect(savedPostscript(save, late)?.finch?.homecoming).toStrictEqual(result)
  }
})

it.each(["town", "bond"] as const)(
  "preserves older %s saves and drops only bad signals",
  (path) => {
    const { beforeDelivery, delivered } = delivery(path, false)
    function readWith(record: CourtRecord, signal: unknown) {
      return readCourtRecord({ ...record, finch: { ...record.finch, signal } }, save)
    }
    expect(readCourtRecord(delivered, save)).toStrictEqual(delivered)
    for (const bad of [
      null,
      false,
      1,
      "Listen",
      "trade ",
      "later",
      ["listen"],
      { text: "trade" },
    ]) {
      const cleaned = readWith(delivered, bad)!
      expect(cleaned).toStrictEqual(delivered)
      expect(savedPostscript(save, cleaned)?.finch?.homecoming).toBeUndefined()
    }
    for (const early of ["listen", "trade"]) {
      expect(readWith(beforeDelivery, early)).toStrictEqual(beforeDelivery)
    }
    expect(readWith({ ...delivered, voyage: "different" }, "listen")).toBeUndefined()
    expect(
      readCourtRecord({ ...delivered, finch: { path, delivered: 1, signal: "trade" } }, save),
    ).toBeUndefined()
  },
)
