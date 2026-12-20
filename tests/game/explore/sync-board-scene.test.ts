import { describe, expect, it } from "vitest"
import { resolveActiveExploreScene } from "@/lib/game/explore/sync-board-scene"
import type { ExploreScene } from "@/lib/game/explore/schema"

const observatory = {
  locationId: "loc_tide_observatory",
  hotspots: [],
  spawns: { default: { x: 0.5, y: 0.5 } },
} as unknown as ExploreScene
const docks = {
  locationId: "loc_harbor_docks",
  hotspots: [],
  spawns: { default: { x: 0.2, y: 0.5 } },
} as unknown as ExploreScene

describe("resolveActiveExploreScene", () => {
  it("follows optimistic travel and story memory world id", () => {
    const scenes = { loc_harbor_docks: docks }
    expect(
      resolveActiveExploreScene(observatory, { world: { currentLocationId: "loc_harbor_docks" } }, scenes, null),
    ).toBe(docks)
    expect(resolveActiveExploreScene(observatory, {}, scenes, "loc_harbor_docks")).toBe(docks)
  })
})