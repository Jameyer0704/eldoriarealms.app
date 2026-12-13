import { describe, expect, it } from "vitest"
import { compactMemoryForPrompt, createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"

describe("structured story memory", () => {
  it("parses a version-1 memory that has no new fields", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const legacy = JSON.parse(JSON.stringify(memory)) as Record<string, unknown>
    delete legacy.journal
    const companions = legacy.companions as Array<Record<string, unknown>>
    for (const c of companions) {
      delete c.voice
      delete c.traits
      delete c.trust
      delete c.tension
    }
    const npcs = legacy.npcs as Array<Record<string, unknown>>
    for (const n of npcs) delete n.traits
    delete (legacy.player as Record<string, unknown>).difficulty
    delete (legacy.player as Record<string, unknown>).rescuesUsed
    legacy.journal = [{ nope: true }]
    const parsed = parseStoryMemory(legacy)
    expect(parsed?.version).toBe(1)
    expect(parsed?.companions.map((c) => c.name)).toContain("Miri Vale")
    expect(parsed?.companions[0]?.voice).toBeUndefined()
    expect(parsed?.companions[0]?.traits).toBeUndefined()
    expect(parsed?.journal).toBeUndefined()
    expect(parsed?.player.difficulty).toBeUndefined()
    expect(parsed?.player.craft).toBeUndefined()
  })

  it("keeps the look line inside a 500 character budget", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "women",
      lookVibe: "Tall fae, golden hair, amber eyes, fae wings, travel cloak, playful.",
    })
    memory.facts = Array.from({ length: 30 }, (_, i) => `Fact number ${i} about the Hollow Crown and the road.`)
    const text = compactMemoryForPrompt(memory, 500)
    expect(text.length).toBeLessThanOrEqual(500)
    expect(text).toContain("### Character look")
    expect(text).toContain("golden hair")
    expect(text).toContain("Hollow Crown")
  })

  it("does not drop a custom primary companion", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      companion: { source: "custom", name: "Rowan", archetype: "gentle-knight", vibe: "tender" },
    })
    expect(memory.companions.some((c) => c.name === "Rowan" && c.primary && c.romanceable)).toBe(true)
  })

  it("round-trips journal and difficulty through parseStoryMemory", () => {
    let memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.player.difficulty = "hard"
    memory.player.rescuesUsed = 1
    memory.companions = memory.companions.map((c) =>
      c.id === "companion_wolf" ? { ...c, recruited: true, trust: 6 } : c,
    )
    memory = syncRelationshipJournal(memory)
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.player.difficulty).toBe("hard")
    expect(parsed?.player.rescuesUsed).toBe(1)
    expect(parsed?.journal?.some((e) => e.id.includes("loyalty"))).toBe(true)
  })

  it("parses a version-1 save that has no lastTurn", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const legacy = JSON.parse(JSON.stringify(memory)) as Record<string, unknown>
    delete legacy.lastTurn
    expect(parseStoryMemory(legacy)?.lastTurn).toBeUndefined()
    expect(parseStoryMemory(legacy)?.version).toBe(1)
  })
})