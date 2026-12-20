import { describe, expect, it } from "vitest"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { parseWorld2dPosition, resolveSpawnPosition } from "@/lib/world2d/position"
import { loadSliceRegion } from "@/lib/world2d/region-loader"
import { buildSceneMapFromPack } from "@/lib/world2d/region-loader"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"

describe("world2d position save/restore", () => {
  const region = loadSliceRegion("harbor_estuary", buildSceneMapFromPack(serializeExploreScenesPack()))

  it("round-trips world2d inside explore story memory", () => {
    const merged = mergeExploreIntoStoryMemory({}, {
      world2d: { regionId: "harbor_estuary", tileX: 45, tileY: 29, facing: "down" },
    })
    const parsed = parseExploreState(merged.explore)
    expect(parseWorld2dPosition(parsed)).toEqual({
      regionId: "harbor_estuary",
      tileX: 45,
      tileY: 29,
      facing: "down",
    })
  })

  it("restores saved tiles when walkable", () => {
    const pos = resolveSpawnPosition(region, {
      regionId: "harbor_estuary",
      tileX: 45,
      tileY: 29,
    })
    expect(pos.tileX).toBe(45)
    expect(pos.tileY).toBe(29)
  })
})