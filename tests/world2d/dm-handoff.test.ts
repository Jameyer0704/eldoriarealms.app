import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { buildWorld2dHotspotRequest, buildWorld2dWarpRequest } from "@/lib/world2d/dm-handoff"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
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
})