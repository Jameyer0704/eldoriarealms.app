import { describe, expect, it } from "vitest"
import {
  applyRumourQuestDiscovery,
  discoverQuestIdsFromRumours,
} from "@/lib/game/quests/rumour-discovery"

describe("rumour-to-quest discovery", () => {
  it("discovers daily letter quest after rumour heard", () => {
    const memory = {
      rumours: [{ id: "rumour_daily_whispers", heardTurn: 1, source: "tavern" }],
      rollingSummary: { chapterIndex: 1 },
    }
    expect(discoverQuestIdsFromRumours(memory)).toContain("q_daily_letters")
    const progress = applyRumourQuestDiscovery(memory, 2)
    const row = progress.find((p) => p.questId === "q_daily_letters")
    expect(row?.status).toBe("available")
  })
})