import { describe, expect, it } from "vitest"
import { WORLD2D_POSITION_UPDATE_SQL } from "@/lib/world2d/player/position-write"

describe("world2d position write SQL", () => {
  it("updates only explore.world2d through jsonb_set", () => {
    expect(WORLD2D_POSITION_UPDATE_SQL).toContain("jsonb_set")
    expect(WORLD2D_POSITION_UPDATE_SQL).toContain("{explore,world2d}")
    expect(WORLD2D_POSITION_UPDATE_SQL).not.toContain("mergeExploreIntoStoryMemory")
  })
})
