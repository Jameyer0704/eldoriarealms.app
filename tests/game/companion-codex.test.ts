import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"
import { buildCompanionCodex } from "@/lib/game/companion-codex"

describe("companion codex", () => {
  it("returns an empty list when there is no memory", () => {
    expect(buildCompanionCodex(null)).toEqual([])
    expect(buildCompanionCodex(undefined)).toEqual([])
  })

  it("lists Hollow Crown companions with a speak prompt and no model cue", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const rows = buildCompanionCodex(memory)
    const miri = rows.find((row) => row.id === "companion_squire")
    expect(miri?.name).toBe("Miri Vale")
    expect(miri?.role).toBe("Brave squire")
    expect(miri?.bondLabel).toBe("New")
    expect(miri?.speakPrompt).toBe("I turn to Miri Vale and ask...")
    expect(rows.some((row) => row.id.startsWith("sera_"))).toBe(false)
    expect(JSON.stringify(rows)).not.toMatch(/LOYALTY|CONFESSION|JEALOUSY|RIVALRY/)
    expect(JSON.stringify(rows)).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
  })

  it("badges Close at affection 8 and remembers a journal line without the cue", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.scene = { ...memory.scene, where: "Rivervale", present: ["Miri Vale"] }
    memory.companions = memory.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true, affection: 8, trust: 6 } : c,
    )
    memory.promises = [{ id: "p1", who: "Miri Vale", text: "Meet at the gate", status: "open" }]
    memory.facts = ["Miri Vale keeps a dented tin whistle.", "Ashfang hates fire."]
    const viewed = syncRelationshipJournal(memory)
    const row = buildCompanionCodex(viewed).find((entry) => entry.id === "companion_squire")
    expect(row?.bondTier).toBe("intimacy")
    expect(row?.bondLabel).toBe("Close")
    expect(row?.affectionPercent).toBe(80)
    expect(row?.trustPercent).toBe(60)
    expect(row?.speakPrompt).toBe("I turn to Miri Vale in Rivervale and ask...")
    expect(row?.moments.some((moment) => moment.includes("steps between you"))).toBe(true)
    expect(row?.moments.some((moment) => moment.includes("tin whistle"))).toBe(true)
    expect(row?.moments.join("\n")).not.toMatch(/craft settings|Do not force/)
    expect(row?.moments.length).toBeLessThanOrEqual(4)
  })

  it("drops a moment that is not safe to show and dedupes facts", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = ["Miri Vale waits.", "Miri Vale waits.", "Miri Vale is in a mature tale."]
    const row = buildCompanionCodex(memory).find((entry) => entry.id === "companion_squire")
    expect(row?.moments.filter((moment) => moment === "Miri Vale waits.")).toHaveLength(1)
    expect(row?.moments.join("\n")).not.toMatch(/mature/)
  })

  it("does not throw when memory fields are missing or the wrong shape", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const broken = {
      ...memory,
      facts: null,
      companions: [null, { id: 4 }, { id: "scout", name: "Lark", role: 3, recruited: true, affection: "high" }],
      promises: [{ who: null, text: null, status: "open" }, "nope"],
      scene: { where: null, present: "Lark" },
      journal: [null, { memory: 1 }],
      npcs: null,
    } as unknown as ReturnType<typeof createEmptyStoryMemory>
    expect(() => buildCompanionCodex(broken)).not.toThrow()
    const rows = buildCompanionCodex(broken)
    expect(rows.map((row) => row.name)).toEqual(["Lark"])
    expect(rows[0]?.role).toBe("Companion")
    expect(rows[0]?.speakPrompt).toBe("I turn to Lark and ask...")
    expect(rows[0]?.moments).toEqual([])
  })

  it("puts recruited companions first and caps the list at 6", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.companions = [
      ...memory.companions,
      ...Array.from({ length: 6 }, (_, index) => ({
        id: `extra_${index}`,
        name: `Extra ${index}`,
        role: "Scout",
        recruited: index === 0,
        affection: index,
        trust: 0,
        romanceable: false,
      })),
    ]
    const rows = buildCompanionCodex(memory)
    expect(rows).toHaveLength(6)
    expect(rows[0]?.recruited).toBe(true)
  })
})