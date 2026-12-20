import { describe, expect, it } from "vitest"
import { buildNpcTalkContext, resolveNpcContentId } from "@/lib/world2d/npc/context"

describe("npc talk context", () => {
  it("maps gran-hesk onto the authored innkeep cast id", () => {
    expect(resolveNpcContentId("gran-hesk")).toBe("gran_innkeep")
  })

  it("builds name, role, lore, map, location and active quest", () => {
    const ctx = buildNpcTalkContext({
      npcId: "ysra-venn",
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
      memory: {
        questProgress: [
          {
            questId: "q-harbor-ysra-crossing",
            status: "active",
            currentStepIds: ["ysra-friend"],
            doneStepIds: [],
            branchChoices: {},
            updatedTurn: 1,
          },
        ],
      },
    })
    expect(ctx.npc_id).toBe("ysra-venn")
    expect(buildNpcTalkContext({ npcId: "hs-npc-ysra-venn", mapId: "harbor_estuary", locationId: "loc-harbor-docks" }).npc_id).toBe(
      "ysra-venn",
    )
    expect(ctx.name).toBe("Ysra Venn")
    expect(ctx.role.toLowerCase()).toMatch(/captain|ferry|harbor/)
    expect(ctx.lore.length).toBeGreaterThan(8)
    expect(ctx.mapId).toBe("harbor_estuary")
    expect(ctx.locationId).toBe("loc-harbor-docks")
    expect(ctx.locationName).toMatch(/Harbor/)
    expect(ctx.activeQuest?.id).toBe("q-harbor-ysra-crossing")
    expect(ctx.activeQuest?.title).toMatch(/Crossing/)
  })

  it("fills Gran Hesk from Rivervale content", () => {
    const ctx = buildNpcTalkContext({
      npcId: "gran-hesk",
      mapId: "rivervale",
      locationId: "loc-tarnished-flagon",
    })
    expect(ctx.name).toBe("Gran Hesk")
    expect(ctx.role.toLowerCase()).toMatch(/flagon|innkeep|proprietor/)
    expect(ctx.locationName.toLowerCase()).toMatch(/flagon|rivervale/)
  })
})
