import { describe, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { canonicalQuestId } from "@/lib/game/quests/quest-ids"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

function turnAt(locationId: string, where: string, worldId?: string) {
  const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  memory.scene = { ...memory.scene, where }
  if (worldId) memory.world = { ...memory.world, currentLocationId: worldId } as typeof memory.world
  const settled = settleAuthoredTurnOnSave(memory, {
    locationId, turn: 1, presentNpcIds: [], storyItemIds: [],
  }).memory
  return {
    progress: readQuestProgress(settled)
      .filter((p) => canonicalQuestId(p.questId) === "q_names_that_fade")
      .map((p) => p.status),
    journal: settled.quests
      .filter((q) => canonicalQuestId(q.id) === "q_names_that_fade")
      .map((q) => q.status),
  }
}

describe("quest offers depend on a resolved location", () => {
  it.each([
    ["loc_harbor_docks", "Rivervale"],
    ["", "Rivervale"],
    ["loc_unknown_place", "loc_unknown_place"],
    ["A mist-covered stair the narrator invented", "A mist-covered stair the narrator invented"],
  ])("no offer at an unresolved location (%s, scene %s)", (locationId, where) => {
    expect(turnAt(locationId, where)).toEqual({ progress: [], journal: [] })
  })

  it.each([
    ["Harbor Docks", "Harbor Docks", "available"],
    ["loc_harbor_docks", "Harbor Docks", "active"],
    ["loc-harbor-docks", "Harbor Docks", "active"],
    ["loc_salt_market", "Salt Market", "available"],
    ["loc_rivervale_quays", "Rivervale Quays", "available"],
    ["frosthold", "Frosthold", "available"],
  ])("surfaces the main quest at resolved location %s", (locationId, where, status) => {
    expect(turnAt(locationId, where)).toEqual({ progress: [status], journal: [status] })
  })

  it("still offers the quest when a Rivervale save records a known world location", () => {
    expect(turnAt("loc_harbor_docks", "Rivervale", "loc_rivervale_quays")).toEqual({
      progress: ["available"],
      journal: ["available"],
    })
  })
})
