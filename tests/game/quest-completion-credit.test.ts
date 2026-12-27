import fs from "node:fs"
import { describe, expect, it } from "vitest"
import { creditQuestCompletions } from "@/lib/game/quests/completion-credit"
import { readQuestFlags } from "@/lib/game/quests/progress"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"

describe("creditQuestCompletions", () => {
  it("totals XP and gold and writes bond, faction, and unlock rewards onto the save", () => {
    const memory = hydrateCanonFields(
      createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
    )
    memory.npcs = [
      {
        id: "miri-lark",
        name: "Miri",
        role: "innkeep",
        voice: "warm",
        want: "keep the ledger honest",
        secret: "",
        gender: "woman",
        romanceable: true,
        affection: 4,
        disposition: "friendly",
        lastSeen: "Lantern & Lark",
        trust: 10,
        tension: 0,
      },
    ]
    const credited = creditQuestCompletions(memory, [
      {
        questId: "q_harbor_names_that_fade",
        rewards: {
          xp: 40,
          gold: 12,
          text: "A quiet thanks.",
          bond: [{ npcId: "miri-lark", kind: "shared_moment" }],
          factionRep: [{ factionId: "harbor_watch", delta: 2 }],
          unlocks: ["unlock_rivervale"],
        },
      },
    ])

    expect(credited.xp).toBe(40)
    expect(credited.gold).toBe(12)
    expect(credited.memory.npcs[0]?.affection).toBeGreaterThan(4)
    expect(credited.memory.world?.factionTensions.harbor_watch).toBe(2)
    expect(readQuestFlags(credited.memory)).toContain("unlock_rivervale")
  })

  it("keeps the fresh quest pin and persists authored completion rewards", () => {
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    const start = engine.indexOf("async function persistStoryMemoryAfterTurn")
    const persist = engine.slice(start)
    expect(persist).toMatch(/if \(freshMemory\.trackedQuestId\) updated\.trackedQuestId = freshMemory\.trackedQuestId/)
    expect(persist).toMatch(/else delete updated\.trackedQuestId/)
    expect(persist).toMatch(/creditQuestCompletions\(updated, settled\.completions\)/)
    expect(persist).toMatch(/storyItemById\(id\)/)
    expect(persist).toMatch(/experience_points: xp/)
  })
})
