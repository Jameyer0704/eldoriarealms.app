import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("hero persistence", () => {
  it("keeps a 400-character look and an initial pace", () => {
    const card = "c".repeat(400)
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: card,
      pacingNote: "Slow-burn tension",
    })
    expect(memory.lookVibe).toHaveLength(400)
    expect(memory.pacingNote).toBe("Slow-burn tension")
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.lookVibe).toHaveLength(400)
    expect(parsed?.pacingNote).toBe("Slow-burn tension")
  })

  it("checks the name and appends kit items without a new model call", () => {
    const action = read("app/actions/character-actions.ts")
    expect(action).toMatch(/heroNameDecision/)
    expect(action).toMatch(/kitItems/)
    expect(action).not.toMatch(/generateText|streamText/)
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/heroMemoryFields/)
    expect(engine).not.toMatch(/Story look:/)
    expect(engine).not.toMatch(/appearanceSummary:/)
  })

  it("keeps library retrieval and sheets free of extra model calls", () => {
    expect(read("lib/game/library-retrieve.ts")).not.toMatch(/generateText|streamText/)
    for (const rel of [
      "components/game/library-codex.tsx",
      "components/game/quest-sheet.tsx",
      "components/game/power-sheet.tsx",
    ]) {
      expect(read(rel)).not.toMatch(/generateText|streamText/)
    }
  })
})