import { describe, expect, it } from "vitest"
import { syncRelationshipRevealFlags } from "@/lib/game/location-reveal-flags"
import { conditionsForLocation } from "@/lib/game/explore/conditions"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { buildRegionMapModel } from "@/lib/game/explore/travel-graph"
import { readExploreTravelWorldState } from "@/lib/game/explore/travel-resolve"
import { readQuestFlags } from "@/lib/game/quests/progress"
import { oldSave, reload } from "../quests/pack-fixture"

const docks = "loc_harbor_docks"
const cove = "loc_ysras_cove"
const docksScene = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))

function ysraStage(memory: ReturnType<typeof oldSave>, stage: string, romanceDeclined?: boolean) {
  const save = reload(memory)
  save.npcs = save.npcs.map((n) =>
    n.id === "ysra_venn" ? { ...n, stage: stage as never, ...(romanceDeclined ? { romanceDeclined: true } : {}) } : n,
  )
  return save
}

describe("Ysra's Cove reveal flag", () => {
  it("sets ysra_cove_unlocked at close friend or when romance is declined", () => {
    const acquaintance = ysraStage(oldSave(), "acquaintance")
    expect(readQuestFlags(syncRelationshipRevealFlags(acquaintance))).not.toContain(
      "ysra_cove_unlocked",
    )
    const friend = ysraStage(oldSave(), "friend")
    expect(readQuestFlags(syncRelationshipRevealFlags(friend))).toContain("ysra_cove_unlocked")
    const declined = ysraStage(oldSave(), "spark", true)
    expect(readQuestFlags(syncRelationshipRevealFlags(declined))).toContain("ysra_cove_unlocked")
  })

  it("exposes the cove on the travel graph once the relationship rule passes", () => {
    const memory = syncRelationshipRevealFlags(ysraStage(oldSave(), "friend"))
    const ctx = conditionsForLocation(docksScene, memory as never, false)
    expect(ctx.questFlags.ysra_cove_unlocked).toBe(true)
    const model = buildRegionMapModel(
      "harbor_estuary",
      readExploreTravelWorldState(memory as never, docks),
      memory as never,
    )
    expect(model.edges.some((e) => e.from === docks && e.to === cove)).toBe(true)
  })
})