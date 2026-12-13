import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, compactMemoryForPrompt, parseStoryMemory } from "@/lib/game/story-memory"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import {
  PLAYER_NOTES_MAX,
  applyFreshPlayerNotes,
  normalizePlayerNotes,
  omitPlayerNotesFromMemory,
  parsePlayerNotes,
} from "@/lib/game/player-notes"

const SENTINEL = "NOTE-SENTINEL-ZEPHYR"

function promptFor(notes: string): string {
  const memory = applyFreshPlayerNotes(
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    notes,
  )
  const system = buildDmSystemPrompt({
    mature: false,
    loveInterest: "anyone",
    memory,
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location: "Rivervale",
    identityLine: "Lyra",
    mechanics: {
      skillBlock: "  Stealth: +2",
      classFeatures: "  - Sneak Attack",
      profBonus: 2,
      strMod: 0,
      dexMod: 2,
      playerDying: false,
    },
  })
  return `${compactMemoryForPrompt(memory)}\n${system}`
}

describe("normalizePlayerNotes", () => {
  it("trims, keeps newlines and tabs, and caps at 2000", () => {
    expect(PLAYER_NOTES_MAX).toBe(2000)
    expect(normalizePlayerNotes("  hello \n\t there  ")).toBe("hello \n\t there")
    expect(normalizePlayerNotes(`a\r\nb\rc`)).toBe("a\nb\nc")
    expect(normalizePlayerNotes(`keep\nthis\u0000\u0007\u001f`)).toBe("keep\nthis")
    expect(normalizePlayerNotes("x".repeat(2001))).toHaveLength(2000)
    expect(normalizePlayerNotes(12)).toBe("")
    expect(normalizePlayerNotes(null)).toBe("")
    expect(normalizePlayerNotes("   \n\t  ")).toBe("")
  })

  it("round-trips through story memory and drops blanks", () => {
    const saved = parseStoryMemory({
      ...createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
      playerNotes: "  lantern oil  ",
    })
    expect(saved?.playerNotes).toBe("lantern oil")
    const cleared = parseStoryMemory({ ...saved, playerNotes: "  " })
    expect(cleared?.playerNotes).toBeUndefined()
    expect(parsePlayerNotes(9)).toBeUndefined()
    expect(applyFreshPlayerNotes(saved!, null).playerNotes).toBeUndefined()
  })

  it("never reaches the DM prompt", () => {
    expect(promptFor(SENTINEL)).not.toContain(SENTINEL)
    const updater = fs.readFileSync("lib/ai/story-memory-updater.ts", "utf8")
    expect(updater).toMatch(/playerNotes:\s*_hiddenNotes/)
    expect(fs.readFileSync("lib/ai/dm-context.ts", "utf8")).not.toMatch(/playerNotes/)
  })

  it("strips notes for a non-owner, including the rewind snapshot", () => {
    const raw = {
      version: 1,
      playerNotes: SENTINEL,
      lastTurn: { memory: { playerNotes: SENTINEL, facts: ["kept"] } },
    }
    const hidden = omitPlayerNotesFromMemory(raw)
    expect(JSON.stringify(hidden)).not.toContain(SENTINEL)
    expect(JSON.stringify(hidden)).toContain("kept")
    expect(omitPlayerNotesFromMemory(null)).toBeNull()
  })
})

describe("savePlayerNotesAction source", () => {
  it("locks the row for the owner and does not call a model or a seat check", () => {
    const action = fs.readFileSync("app/actions/notes-actions.ts", "utf8")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/export async function savePlayerNotesAction/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id !== userId/)
    expect(action).not.toMatch(/players/)
    expect(action).toMatch(/normalizePlayerNotes/)
    expect(action).toMatch(/applyFreshPlayerNotes/)
    expect(action).toMatch(/checkRateLimit\(`player-notes:\$\{userId\}`/)
    expect(action).toMatch(/limit: 20/)
    expect(action).toMatch(/windowSeconds: 60/)
    expect(action).not.toMatch(/generateText|buildDmSystemPrompt|grantCredits/)
    const games = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const start = games.indexOf("export async function getGameSession")
    const end = games.indexOf("export async function getSessionStoryMemory")
    const fn = games.slice(start, end)
    expect(fn).toMatch(/omitPlayerNotesFromMemory/)
    expect(fn).toMatch(/owner_user_id === userId/)
    const listStart = games.indexOf("export async function getMyGameSessions")
    const listEnd = games.indexOf("export async function pauseGameSession")
    const listFn = games.slice(listStart, listEnd)
    expect(listFn).toMatch(/omitPlayerNotesFromMemory\(session\.story_memory/)
    expect(listFn).toMatch(/owner_user_id === userId/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/applyFreshPlayerNotes/)
    expect(engine).toMatch(/parsePlayerNotes/)
  })
})