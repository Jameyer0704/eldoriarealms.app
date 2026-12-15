import { expect, it } from "vitest"
import { courtLetter } from "@/lib/game/court-letter"
import { courtPostscript } from "@/lib/game/court-postscript"
import { readTide, type TideSave } from "@/lib/game/tideglass"
import type { GameEvent } from "@/lib/types"

const voyage = (side = "ferry", bond = "pact", extra: string[] = []) =>
  readTide({ version: 1, moves: [side, "align", bond, "hide", ...extra, "court"], die: 8 })!
const event = (kind: GameEvent["event_type"], message: string, player = "mira"): GameEvent => ({
  event_type: kind,
  message,
  player_id: player,
  created_at: "2026-01-01",
  id: message,
  session_id: "test",
})
const sent = (text: string) => event("player_action", "**Mira:** " + text)
const confirmed = event("narration", "A courier returns.")
const read = (save: TideSave, events: GameEvent[]) => courtPostscript(save, events, "mira", "Mira")
function accept(save: TideSave) {
  return read(save, [sent(courtLetter(save)!.reply), confirmed])!
}

it("only unlocks a postscript for a confirmed, unedited suggestion from this hero", () => {
  const save = voyage()
  const letter = courtLetter(save)!
  const message = sent(letter.reply)
  expect(read(save, [message])).toBeUndefined()
  expect(read(save, [message, sent("Another thought"), confirmed])).toBeUndefined()
  expect(read(save, [sent(letter.reply + " Perhaps."), confirmed])).toBeUndefined()
  expect(read(save, [message, { ...confirmed, player_id: "someone else" }])).toBeUndefined()
  expect(read(save, [{ ...message, player_id: "someone else" }, confirmed])).toBeUndefined()
  const accepted = [message, confirmed]
  const note = read(save, accepted)!
  expect(note.message).toContain("Linet")
  const continued = [...accepted, sent(note.draft), confirmed]
  expect(read(save, continued)?.followed).toBe(true)
  expect(read(save, continued.slice(0, 2))?.followed).toBe(false)
  expect(read(save, continued.slice(0, 1))).toBeUndefined()
})

it("keeps the original invitation available after requesting time", () => {
  const save = voyage("writ", "dance")
  const letter = courtLetter(save)!
  const later = [sent(letter.defer), confirmed]
  expect(read(save, later)).toMatchObject({ deferred: true, draft: letter.reply })
  expect(read(save, [...later, sent(letter.reply), confirmed])?.message).toContain("star chart")
})
it("distinguishes rivalry, oath, romance and parting", () => {
  expect(accept(voyage("writ")).message).toContain("entire night")
  expect(accept(voyage("writ", "defy")).message).toContain("green glove")
  expect(accept(voyage("ferry", "dance")).message).toContain("music box")
  expect(accept(voyage("ferry", "dance", ["bell", "melt", "solo", "break"])).message).toContain(
    "staying here",
  )
})
it.each([
  ["signal", "answer", "blue glass lens"],
  ["rota", "match", "wax key impression"],
  ["exchange", "trace", "copper signature plate"],
])("uses earned evidence from %s", (decision, move, item) => {
  const path = ["bell", "melt", "share", "break", "archive", "lbm", "witness", "loft", decision]
  expect(accept(voyage("ferry", "pact", path)).draft).not.toContain(item)
  expect(accept(voyage("ferry", "pact", [...path, move])).draft).toContain(item)
})
