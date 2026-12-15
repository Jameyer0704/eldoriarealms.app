// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest"
import type { GameEvent } from "@/lib/types"
import { clearComposerDraft, loadComposerDraft, saveComposerDraft } from "@/lib/game/composer-draft"
import { courtLetter } from "@/lib/game/court-letter"
import { recoverCourt, savedPostscript } from "@/lib/game/court-postscript"
import { courtRecap } from "@/lib/game/court-recap"
import { formatPlayerActionMessage, mergeEventsById } from "@/lib/game/events"
import { markTurn, readTurn, returningTurn } from "@/lib/game/returning-turn"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { readTide } from "@/lib/game/tideglass"

const session = "11111111-1111-4111-8111-111111111111"
const save = readTide({ version: 1, moves: ["writ", "trade", "dance", "hide", "court"] })!
const draft = courtLetter(save)!.reply
const written = formatPlayerActionMessage("Mira", draft)
function row(index: number, type: GameEvent["event_type"], message: string): GameEvent {
  return {
    id: "row-" + index,
    session_id: session,
    player_id: type === "system" ? null : "mira",
    event_type: type,
    message,
    created_at: new Date(1000 * index).toISOString(),
  }
}
const opening = row(1, "narration", "The courier awaits a reply.")
const first = row(2, "player_action", written)
const retry = row(4, "player_action", written)
const answer = row(5, "narration", "The courier returns.")

afterEach(() => {
  markTurn(session)
  clearComposerDraft(localStorage, session)
})

it.each([
  "The Dungeon Master is momentarily unavailable. Please try your action again.",
  "The Dungeon Master isn't connected yet.",
])("distinguishes a retry from an older rejected turn after %s", (reason) => {
  const history = [opening, first, row(3, "system", reason)]
  markTurn(session, history)
  const anchor = readTurn(session)!
  const status = (rows: GameEvent[]) =>
    returningTurn(rows, anchor, "mira", "Mira", draft, anchor.started + 500)
  expect(status(history)).toBe("checking")
  expect(status([...history, retry])).toBe("waiting")
  expect(status([...history, retry, answer])).toBe("answered")
  expect(status([...history, retry, row(5, "system", reason)])).toBe("failed")
})

it("keeps a stale retry unconfirmed if the failure boundary has aged out of the log", () => {
  const failure = row(3, "system", "The Dungeon Master is momentarily unavailable.")
  markTurn(session, [opening, first, failure])
  const anchor = readTurn(session)!
  const incomplete = [opening, first, answer]
  expect(returningTurn(incomplete, anchor, "mira", "Mira", draft, anchor.started + 10000)).toBe(
    "unknown",
  )
})

it("restores one legacy postscript from overlapping delayed event pages while preserving a newer draft", () => {
  const watch = row(3, "system", "The watch changes.")
  markTurn(session, [watch])
  const anchor = readTurn(session)!
  saveComposerDraft(localStorage, session, draft)
  const pending = mergeEventsById([watch], [watch, retry])
  expect(recoverCourt(save, pending, "mira", "Mira").stage).toBe("invited")
  expect(returningTurn(pending, anchor, "mira", "Mira", draft, anchor.started + 89999)).toBe(
    "waiting",
  )
  saveComposerDraft(localStorage, session, "I wait at the quay.")
  const newerDraft = loadComposerDraft(localStorage, session)!
  const confirmed = mergeEventsById(pending, [answer, retry, answer])
  const now = anchor.started + 90001
  expect(returningTurn(confirmed, anchor, "mira", "Mira", newerDraft, now)).toBe("unknown")
  expect(returningTurn(confirmed, anchor, "mira", "Mira", draft, now)).toBe("answered")
  const record = recoverCourt(save, confirmed, "mira", "Mira")
  expect(record.stage).toBe("postscript")
  const memory = parseStoryMemory({
    ...createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }),
    starterScenarioId: "sunken-court",
    tideglass: save,
    courtRecord: record,
  })!
  const note = savedPostscript(memory.tideglass!, memory.courtRecord!)!
  const pages = courtRecap(note, memory.tideglass)
  expect(pages.filter((p) => p.title === note.heading)).toHaveLength(1)
  expect(JSON.stringify(pages)).not.toContain(newerDraft)
  expect(JSON.stringify(record)).not.toContain(draft)
  expect(loadComposerDraft(localStorage, session)).toBe(newerDraft)
})
