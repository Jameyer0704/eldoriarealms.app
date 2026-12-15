import { afterEach, expect, it, vi } from "vitest"
import type { GameEvent } from "@/lib/types"
import { markTurn, readTurn, returningTurn, storyPanel } from "@/lib/game/returning-turn"
import { checkChoice, rememberChoice, pendingChoice } from "@/lib/game/tide-recovery"
import { readTide, tideStart } from "@/lib/game/tideglass"

it("switches from the saved court to a late reply without offering a new opening", () => {
  const waiting = { initializing: false, hasNarration: false, stream: null, courtStage: "answered" }
  expect(storyPanel(waiting)).toBe("return")
  expect(storyPanel({ ...waiting, stream: "The pilots" })).toBe("story")
  expect(storyPanel({ ...waiting, hasNarration: true })).toBe("story")
})

it("offers retry for an empty opening only after loading ends", () => {
  const empty = { initializing: false, hasNarration: false, stream: null }
  expect(storyPanel({ ...empty, initializing: true })).toBe("loading")
  expect(storyPanel({ ...empty, courtStage: "invited" })).toBe("retry")
  expect(storyPanel(empty)).toBe("retry")
  expect(storyPanel({ ...empty, hasNarration: true })).toBe("story")
})

const draft = "I read the ledger."
const anchor = { after: "opening", started: 500 }
function row(
  id: string,
  event_type: GameEvent["event_type"],
  message: string,
  player_id = "mira",
): GameEvent {
  return {
    id,
    event_type,
    message,
    session_id: "tale",
    player_id,
    created_at: new Date().toISOString(),
  }
}
const opening = row("opening", "narration", "A brass book.")
const action = row("first", "player_action", "**Mira:** " + draft)
const reply = row("response", "narration", "A silver ticket.")
const status = (events: GameEvent[], text = draft, now = 1000) =>
  returningTurn(events, anchor, "mira", "Mira", text, now)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it("checks only actions after the saved narration and never matches a previous repetition", () => {
  expect(status([action, reply, opening])).toBe("checking")
  expect(status([action, reply, opening], draft, 11000)).toBe("unknown")
  expect(status([action, reply], draft, 11000)).toBe("unknown")
})
it("keeps the submitted words until the same player's response arrives", () => {
  expect(status([opening, action])).toBe("waiting")
  expect(status([opening, action, reply])).toBe("answered")
  expect(status([opening, action, reply], "Heart: " + draft)).toBe("answered")
  expect(status([opening, action, reply], "I close the book.")).toBe("unknown")
  expect(status([opening, { ...action, player_id: "other" }, reply])).toBe("unknown")
  expect(status([opening, action, { ...reply, player_id: "other" }])).toBe("waiting")
  expect(status([opening, action, { ...action, id: "next" }, reply])).toBe("unknown")
})
it("unlocks recovery on a reported failure or a timeout without assuming success", () => {
  expect(
    status([
      opening,
      action,
      row("failed", "system", "The Dungeon Master is momentarily unavailable."),
      reply,
    ]),
  ).toBe("failed")
  expect(status([opening, action], draft, 90500)).toBe("unknown")
  expect(status([opening, action, reply], draft, 90500)).toBe("answered")
})
it("keeps only event and move identifiers, isolated by adventure and discarded after advancement", () => {
  const records = new Map<string, string>()
  vi.stubGlobal("sessionStorage", {
    setItem: (k: string, v: string) => records.set(k, v),
    getItem: (k: string) => records.get(k),
    removeItem: (k: string) => records.delete(k),
  })
  const oldPhoneHistory = [opening, action]
  Object.defineProperty(oldPhoneHistory, "findLast", { value: undefined })
  markTurn("one", oldPhoneHistory)
  expect(readTurn("one")?.after).toBe("opening")
  expect(readTurn("two")).toBeNull()
  expect([...records.values()].join("")).not.toContain(draft)
  markTurn("one")
  expect(readTurn("one")).toBeNull()
  rememberChoice("one", 0, "ferry")
  expect(pendingChoice("one", tideStart())).toBe("ferry")
  expect(pendingChoice("two", tideStart())).toBeUndefined()
  expect(pendingChoice("one", { version: 1, moves: ["ferry"] })).toBeUndefined()
  expect(records.size).toBe(0)
  rememberChoice("one", 0, "align")
  expect(pendingChoice("one", tideStart())).toBeUndefined()
})
it("observes a late commit without applying another move or inventing a roll", async () => {
  vi.useFakeTimers()
  const start = readTide({ version: 1, moves: ["ferry"] })!
  const saved = readTide({ version: 1, moves: ["ferry", "align"], die: 4 })!
  const read = vi.fn().mockResolvedValueOnce(start).mockResolvedValueOnce(saved)
  const check = checkChoice(start, read, new AbortController().signal)
  await vi.runAllTimersAsync()
  expect(await check).toEqual(saved)
  expect(read).toHaveBeenCalledTimes(2)
})
it("stops after a bounded set of reads and drops a late result on unmount", async () => {
  vi.useFakeTimers()
  const read = vi.fn().mockResolvedValue(tideStart())
  const controller = new AbortController()
  const check = checkChoice(tideStart(), read, controller.signal)
  await vi.runAllTimersAsync()
  expect(await check).toBeUndefined()
  expect(read).toHaveBeenCalledTimes(4)
  const pending = checkChoice(
    tideStart(),
    async () => ({ version: 1, moves: ["writ"] }),
    controller.signal,
  )
  controller.abort()
  expect(await pending).toBeUndefined()
})

it("recovers from the last retained event after chat expiry without trusting an empty log", () => {
  const storage = new Map<string, string>()
  vi.stubGlobal("sessionStorage", {
    setItem: (key: string, value: string) => storage.set(key, value),
    getItem: (key: string) => storage.get(key),
    removeItem: (key: string) => storage.delete(key),
  })
  const system = row("watch", "system", "The watch changes.")
  markTurn("tale", [system])
  const anchor = readTurn("tale")!
  expect(anchor.after).toBe("watch")
  const check = (rows: GameEvent[], text = draft) =>
    returningTurn(rows, anchor, "mira", "Mira", text, anchor.started + 2000)
  expect(check([system, action])).toBe("waiting")
  expect(check([system, action, reply])).toBe("answered")
  expect(check([system, action, reply], "My new draft.")).toBe("unknown")
  expect(check([action, reply, system])).toBe("checking")
  expect(check([action, reply])).toBe("checking")
  markTurn("tale", [])
  expect(readTurn("tale")).toBeNull()
})
