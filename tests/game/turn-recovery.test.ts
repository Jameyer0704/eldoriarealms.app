import { expect, it } from "vitest"
import { claimMatches, rollTurn } from "@/lib/game/roll-turn"
import { buildDmChatHistory } from "@/lib/ai/dm-context"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { STARTER_SCENARIOS, starterScenarioById } from "@/lib/game/starter-scenarios"
import { authSwitchHref, resolveAuthReturnFromSearchParams, signupRedirect } from "@/lib/auth-return-path"
import { isStoryLogNearEnd } from "@/lib/client/scroll-story-log"

const intent = { id: "a", event_type: "player_action", player_id: "p", message: "**Ivy:** I ask Miri for the key." }
const check = { ...intent, id: "b", event_type: "narration", message: "🎲 ROLL: d20+2 for Persuasion (DC 12)" }
const data = { dice: "d20", results: [15], total: 17, dc: 12, modifier: 2, purpose: "Persuasion", success: true }
const rolled = { ...intent, id: "c", event_type: "dice_roll", message: "17", dice_data: data }
const failed = { ...intent, id: "d", event_type: "system", message: "Dungeon Master unavailable" }
const answer = { ...check, id: "e", message: encodeNarrationMessage("Miri hands you the key.", ["Leave the inn"]) }

it("resumes an older committed check after provider failure and stops after narration", () => {
  expect(rollTurn([intent, check])?.saved).toBeNull()
  expect(rollTurn([intent, check, rolled, failed])?.saved?.data.total).toBe(17)
  expect(rollTurn([check, rolled, failed, answer])).toBeNull()
  expect(rollTurn([check, rolled, failed, intent])).toBeNull()
})

it("only the active attempt for the original narration may finish", () => {
  const claim = { id: "c", requestId: "b", attempt: "new" }
  const current = rollTurn([check, { ...rolled, dice_data: { ...data, attempt: "new", requestId: "b" } }])
  expect(claimMatches(current, claim)).toBe(true)
  expect(claimMatches(current, { ...claim, attempt: "expired" })).toBe(false)
  expect(claimMatches(current, { ...claim, requestId: "later" })).toBe(false)
  expect(claimMatches(rollTurn([check, rolled, answer]), claim)).toBe(false)
})

it("keeps intent but excludes the duplicate result, errors, choices and current action", () => {
  expect(buildDmChatHistory([failed, rolled, check, intent], "[DICE ROLL RESULT] 17").map(t => t.content))
    .toEqual([intent.message, check.message])
  expect(buildDmChatHistory([intent, answer], "I ask Miri for the key.")).toEqual([
    { role: "assistant", content: "Miri hands you the key." },
  ])
  expect(buildDmChatHistory([answer], "BEGIN THE ADVENTURE", 0)).toEqual([])
})

it("stops following when the reader scrolls up even a single line", () => {
  const log = { querySelector: () => null, scrollHeight: 800, clientHeight: 300, scrollTop: 480 }
  expect(isStoryLogNearEnd(log as unknown as HTMLDivElement)).toBe(false)
  log.scrollTop = 499
  expect(isStoryLogNearEnd(log as unknown as HTMLDivElement)).toBe(true)
})

it.each(STARTER_SCENARIOS)("keeps $id through signup and a switch to login", world => {
  const back = (href: string) => resolveAuthReturnFromSearchParams({
    next: new URL(href, "https://example.test").searchParams.get("next") ?? undefined,
  })
  const signup = back(signupRedirect("/?scenario=" + world.id))
  const login = back(authSwitchHref("login", signup))
  expect(starterScenarioById(new URL(login, "https://example.test").searchParams.get("scenario"))).toEqual(world)
})
