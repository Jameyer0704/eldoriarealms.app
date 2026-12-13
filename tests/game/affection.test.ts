import { describe, expect, it } from "vitest"
import {
  createEmptyStoryMemory,
  diffBonds,
  milestoneCueLines,
} from "@/lib/game/story-memory"

describe("companion affection", () => {
  it("marks a crossing from 4 to 5 as trust and ignores an unchanged bond", () => {
    const prev = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const next = structuredClone(prev)
    const miri = next.companions.find((c) => c.name === "Miri Vale")!
    miri.recruited = true
    miri.affection = 5
    const deltas = diffBonds(prev, next).filter((d) => d.name === "Miri Vale")
    expect(deltas).toHaveLength(1)
    expect(deltas[0]?.milestone).toBe("trust")
    expect(diffBonds(next, next)).toEqual([])
  })

  it("writes a banter cue only once a bond is warm", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) =>
      n.id === "sera_llerivalen" ? { ...n, affection: 5 } : n,
    )
    expect(milestoneCueLines(memory).join("\n")).toMatch(/Seraphine DuMont/)
    expect(milestoneCueLines(memory).join("\n")).toMatch(/Do not force it/)
  })
})