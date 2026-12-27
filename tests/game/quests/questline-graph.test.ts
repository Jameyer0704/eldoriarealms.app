import { describe, expect, it } from "vitest"
import {
  QUESTLINE_COMPANION_QUESTS,
  QUESTLINE_MAIN_QUESTS,
  QUESTLINE_SIDE_TEMPLATES,
  instantiateSideQuests,
} from "@/lib/game/content/quests"
import { DEFAULT_QUEST_REGISTRIES } from "@/lib/game/content/quests/registries"
import { validateQuestGraph } from "@/lib/game/quests/graph"
import { ALL_QUEST_DEFS } from "@/lib/game/quests/authored"

describe("questline graph validation", () => {
  it("ships a main questline of at least six quests across world regions", () => {
    expect(QUESTLINE_MAIN_QUESTS.length).toBeGreaterThanOrEqual(6)
    const regions = new Set(QUESTLINE_MAIN_QUESTS.map((q) => q.regionId))
    expect(regions.size).toBeGreaterThanOrEqual(6)
    expect(QUESTLINE_MAIN_QUESTS.every((q) => q.kind === "main")).toBe(true)
  })

  it("ships three PG-13 companion quests for romanceable adults", () => {
    expect(QUESTLINE_COMPANION_QUESTS).toHaveLength(3)
    const npcIds = QUESTLINE_COMPANION_QUESTS.map((q) => q.romanceNpcId)
    expect(new Set(npcIds).size).toBe(3)
    for (const quest of QUESTLINE_COMPANION_QUESTS) {
      expect(quest.kind).toBe("romance")
      expect(quest.romanceNpcId).toBeTruthy()
      expect(DEFAULT_QUEST_REGISTRIES.romanceNpcIds.has(quest.romanceNpcId!)).toBe(true)
    }
  })

  it("ships at least eight seeded side-quest templates", () => {
    expect(QUESTLINE_SIDE_TEMPLATES.length).toBeGreaterThanOrEqual(8)
  })

  it("validates main, companion, and instantiated side graphs against stub registries", () => {
    const sides = instantiateSideQuests("graph-seed")
    const result = validateQuestGraph(
      [...QUESTLINE_MAIN_QUESTS, ...QUESTLINE_COMPANION_QUESTS, ...sides],
      DEFAULT_QUEST_REGISTRIES,
    )
    expect(result.issues).toEqual([])
    expect(result.ok).toBe(true)
  })

  it("registers questline defs on the client catalog", () => {
    for (const quest of [...QUESTLINE_MAIN_QUESTS, ...QUESTLINE_COMPANION_QUESTS]) {
      expect(ALL_QUEST_DEFS.some((row) => row.id === quest.id)).toBe(true)
    }
  })

  it("reports unreachable stages and missing registry targets", () => {
    const broken = {
      ...QUESTLINE_MAIN_QUESTS[0]!,
      id: "ql_broken",
      startStepId: "missing",
      steps: [
        {
          id: "orphan",
          title: "Orphan",
          journalText: "This stage cannot be reached.",
          locationId: "loc_does_not_exist",
          completeWhen: { type: "talk" as const, npcId: "nobody" },
          next: [],
        },
      ],
    }
    const result = validateQuestGraph([broken], DEFAULT_QUEST_REGISTRIES)
    expect(result.ok).toBe(false)
    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(["missing_start", "unreachable_stage", "missing_location", "missing_npc"]),
    )
  })
})
