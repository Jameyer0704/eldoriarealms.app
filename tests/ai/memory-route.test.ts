import { describe, expect, it } from "vitest"
import { getSummaryFallbackModelId, hasOpenRouter, resolveMemoryRoute } from "@/lib/ai/provider"
import { mergeMemory, memoryUpdateSchema } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

const grokFixture = `{
  "scene": { "where": "Rivervale", "present": ["Kael"], "timeOfDay": "dusk", "tension": 2, "beat": "quiet" },
  "facts": ["The bridge toll ledger has a blank coin."],
  "npcs": [{ "id": "kael_rivervale", "affection": 3, "disposition": "wary", "lastSeen": "Lantern Bridge" }],
  "threads": [{ "id": "hollow_crown", "title": "The Hollow Crown", "stakes": "Names fade", "status": "open" }],
  "promises": [{ "id": "promise_1", "who": "Hero", "text": "Return at dawn", "status": "open" }],
  "grants": [{ "kind": "item", "id": "lantern_bullseye" }],
  "questMarks": [{ "questId": "rivervale_lantern_debt", "objectiveId": "rivervale_lantern_debt_1", "done": true }]
}`

const llamaFixture = grokFixture

describe("memory route", () => {
  it("targets Llama on OpenRouter when configured", () => {
    if (!hasOpenRouter()) {
      expect(getSummaryFallbackModelId()).toContain("llama")
      return
    }
    const route = resolveMemoryRoute()
    expect(route.modelName).toBe(getSummaryFallbackModelId())
    expect(route.provider).toBe("openrouter")
  })

  it("preserves threads, promises, affection, and item ids through mergeMemory", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.npcs = [
      ...base.npcs,
      {
        id: "kael_rivervale",
        name: "Kael Thorn",
        role: "Scout",
        voice: "dry",
        want: "truth",
        secret: "hidden",
        gender: "man",
        romanceable: true,
        affection: 1,
        disposition: "neutral",
        lastSeen: "bridge",
      },
    ]
    for (const label of [grokFixture, llamaFixture]) {
      const parsed = memoryUpdateSchema.parse(JSON.parse(label))
      const merged = mergeMemory(base, parsed)
      expect(merged.threads.some((t) => t.id === "hollow_crown")).toBe(true)
      expect(merged.promises?.some((p) => p.id === "promise_1")).toBe(true)
      expect(merged.npcs.find((n) => n.id === "kael_rivervale")?.affection).toBe(3)
      expect(merged.heldItemIds).toContain("lantern_bullseye")
    }
  })
})