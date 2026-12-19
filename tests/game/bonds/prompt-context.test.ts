import { describe, expect, it } from "vitest"
import { buildBondPromptContext } from "@/lib/game/bonds/prompt-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("bond prompt context", () => {
  it("stays within 600 chars with at most 3 memory entries", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const npc = memory.npcs.find((n) => n.id === "kael_rivervale")!
    memory.scene.present = [npc.id]
    memory.npcs = memory.npcs.map((n) =>
      n.id === npc.id
        ? {
            ...n,
            stage: "friend",
            memory: [
              { id: "1", turn: 1, npcId: n.id, kind: "kindness", text: "One", weight: 1 },
              { id: "2", turn: 2, npcId: n.id, kind: "kindness", text: "Two", weight: 2 },
              { id: "3", turn: 3, npcId: n.id, kind: "kindness", text: "Three", weight: 3 },
              { id: "4", turn: 4, npcId: n.id, kind: "kindness", text: "Four", weight: 3 },
            ],
          }
        : n,
    )
    const block = buildBondPromptContext(
      { npcs: memory.npcs, companions: memory.companions, scene: memory.scene },
      [npc.id],
      600,
    )
    expect(block.length).toBeLessThanOrEqual(600)
    expect(block).toContain("weight-3 memory")
    const bullets = (block.match(/•/g) ?? []).length
    expect(bullets).toBeLessThanOrEqual(3)
  })
})