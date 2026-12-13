import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, compactMemoryForPrompt } from "@/lib/game/story-memory"

const EVENT_A = "11111111-1111-4111-8111-111111111111"

describe("toggleTurnReactionAction source", () => {
  it("locks the row for the owner, checks narration, and does not call a model or a seat", () => {
    const action = fs.readFileSync("app/actions/reaction-actions.ts", "utf8")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/export async function toggleTurnReactionAction/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id !== userId/)
    expect(action).not.toMatch(/from "@\/lib\/db\/schema"[\s\S]*\bplayers\b/)
    expect(action).not.toMatch(/\bplayers\b/)
    expect(action).toMatch(/event_type !== "narration"/)
    expect(action).toMatch(/toggleTurnReaction/)
    expect(action).toMatch(/checkRateLimit\(`turn-reaction:\$\{userId\}`/)
    expect(action).toMatch(/limit: 30/)
    expect(action).toMatch(/windowSeconds: 60/)
    expect(action).not.toMatch(/generateText|buildDmSystemPrompt|grantCredits/)
  })

  it("omits reactions for non-owners and keeps them out of the narrator", () => {
    const games = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const start = games.indexOf("export async function getGameSession")
    const end = games.indexOf("export async function getSessionStoryMemory")
    expect(games.slice(start, end)).toMatch(/omitTurnReactionsFromMemory/)
    const listStart = games.indexOf("export async function getMyGameSessions")
    const listEnd = games.indexOf("export async function pauseGameSession")
    expect(games.slice(listStart, listEnd)).toMatch(/omitTurnReactionsFromMemory/)
    const updater = fs.readFileSync("lib/ai/story-memory-updater.ts", "utf8")
    expect(updater).toMatch(/turnReactions:\s*_hiddenReactions/)
    expect(fs.readFileSync("lib/ai/dm-context.ts", "utf8")).not.toMatch(/turnReactions/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/applyFreshTurnReactions/)
    expect(engine).toMatch(/parseTurnReactions/)
    const opening = engine.slice(
      engine.indexOf("export async function prepareGameStoryOpening"),
      engine.indexOf("export async function streamGameStoryOpening"),
    )
    expect(opening).toMatch(/parseTurnReactions/)
    expect(opening).not.toMatch(/lastTurn/)
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.turnReactions = { [EVENT_A]: "favorite" }
    expect(compactMemoryForPrompt(memory)).not.toContain("turnReactions")
    expect(compactMemoryForPrompt(memory)).not.toContain(EVENT_A)
  })
})