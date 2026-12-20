import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import {
  buildWorld2dHotspotRequest,
  buildWorld2dWarpRequest,
  findWorld2dHotspot,
  isWorld2dDmVerb,
  verbForWorld2dHotspot,
} from "@/lib/world2d/dm-handoff"
import { canonicalHotspotId, canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { getRegionJson } from "@/lib/world2d/region-loader"

describe("world2d DM handoff", () => {
  const pack = serializeExploreScenesPack()
  const harborScene = pack.loc_harbor_docks ?? Object.values(pack).find((s) => s.locationId === "loc-harbor-docks")!

  const ctx = {
    sessionId: "sess-test",
    clientTurn: 0,
    scene: harborScene,
    exploreState: parseExploreState({}),
    conditionContext: { time: "afternoon" as const, allowMature: false, questFlags: {} },
  }

  it("builds the same explore action shape as ExploreBoard radial talk", () => {
    const req = buildWorld2dHotspotRequest(ctx, "talk", "hs-ysra")
    expect(req.action.verb).toBe("talk")
    expect(canonicalHotspotId(req.action.target?.id ?? "")).toBe("hs-ysra")
    expect(req.locationId).toBe("loc-harbor-docks")
    expect(req.action.source).toBe("radial")
  })

  it("builds region warp travel for harbor → rivervale", () => {
    const warp = getRegionJson("harbor_estuary").warps[0]!
    const { request, hint } = buildWorld2dWarpRequest(ctx, warp, getRegionJson("harbor_estuary"))
    expect(request.action.verb).toBe("travel")
    expect(request.action.target?.id).toBe("loc-lantern-bridge")
    expect(hint).toMatch(/Rivervale|Lantern/i)
  })

  it("uses go_through for rivervale → harbor warp", () => {
    const riverScene = Object.values(pack).find((s) => s.locationId === "loc-lantern-bridge")
    if (!riverScene) return
    const warp = getRegionJson("rivervale").warps[0]!
    const { request } = buildWorld2dWarpRequest(
      { ...ctx, scene: riverScene },
      warp,
      getRegionJson("rivervale"),
    )
    expect(request.action.verb).toBe("go_through")
    expect(request.action.target?.id).toBe("hs-exit-harbor-docks")
  })

  it("matches shipped hs-npc ids to canonical overlay ids", () => {
    expect(canonicalHotspotId("hs-npc-ysra-venn")).toBe("hs-ysra")
    expect(canonicalHotspotId("hs-ysra")).toBe("hs-ysra")
    expect(canonicalNpcId("hs-npc-ysra-venn")).toBe("ysra-venn")
    expect(canonicalNpcId("hs-orren")).toBe("orren-vale")
    const ysra = findWorld2dHotspot(harborScene, "hs-ysra")
    expect(ysra?.id).toBeTruthy()
    expect(canonicalHotspotId(ysra!.id)).toBe("hs-ysra")
  })

  it("keeps talk, go_through, open, pick_up and buy instead of rewriting to inspect", () => {
    expect(isWorld2dDmVerb("talk")).toBe(true)
    expect(isWorld2dDmVerb("go_through")).toBe(true)
    expect(isWorld2dDmVerb("open")).toBe(true)
    expect(isWorld2dDmVerb("pick_up")).toBe(true)
    expect(isWorld2dDmVerb("buy")).toBe(true)
    expect(verbForWorld2dHotspot(harborScene, "hs-ysra")).toBe("talk")
    expect(verbForWorld2dHotspot(harborScene, "hs-npc-ysra-venn")).toBe("talk")
    expect(verbForWorld2dHotspot(harborScene, "hs-crates")).toBe("open")
    expect(verbForWorld2dHotspot(harborScene, "hs-salt-glass-bead")).toBe("pick_up")
    expect(verbForWorld2dHotspot(harborScene, "hs-rope-seller")).toBe("buy")
    const door = harborScene.hotspots.find((h) => h.defaultAction === "go_through")
    expect(door).toBeTruthy()
    expect(verbForWorld2dHotspot(harborScene, door!.id)).toBe("go_through")
    const talk = buildWorld2dHotspotRequest(ctx, verbForWorld2dHotspot(harborScene, "hs-ysra"), "hs-ysra")
    expect(talk.action.verb).toBe("talk")
    expect(talk.action.target?.id).toBe(findWorld2dHotspot(harborScene, "hs-ysra")!.id)
  })
})