import { describe, expect, it } from "vitest"
import {
  QUESTLINE_SIDE_TEMPLATES,
  instantiateSideQuest,
  instantiateSideQuests,
} from "@/lib/game/content/quests"

describe("seeded side-quest variants", () => {
  it("is deterministic for the same seed", () => {
    const a = instantiateSideQuests("campaign-seed-alpha")
    const b = instantiateSideQuests("campaign-seed-alpha")
    expect(a).toEqual(b)
  })

  it("changes targets, locations, or rewards when the seed changes", () => {
    const template = QUESTLINE_SIDE_TEMPLATES[0]!
    const seen = new Set<string>()
    for (const seed of ["seed-a", "seed-b", "seed-c", "seed-d", "seed-e", "seed-f"]) {
      const quest = instantiateSideQuest(template.id, seed)
      seen.add(
        JSON.stringify({
          location: quest.steps[0]?.locationId,
          npc: quest.steps[0]?.npcIds,
          item: quest.rewards.items,
          gold: quest.rewards.gold,
          target: quest.steps[0]?.completeWhen,
        }),
      )
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it("instantiates at least eight playable side quests", () => {
    const quests = instantiateSideQuests("eight-sides")
    expect(quests.length).toBeGreaterThanOrEqual(8)
    expect(quests.every((q) => q.kind === "world" && q.steps.length > 0)).toBe(true)
  })
})
