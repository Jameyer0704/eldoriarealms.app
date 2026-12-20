import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { loadAuthoredLocations } from "@/lib/content/authored"
import { loadAllExploreScenes, requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS, exploreSceneSchema, sceneExitSchema } from "@/lib/game/explore/schema"

describe("explore schema", () => {
  it("validates Sage-embedded Harbor Docks (Zod + walk grid shape)", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    expect(scene.region).toBe("harbor-estuary")
    expect(scene.walkable).toHaveLength(EXPLORE_WALK_ROWS)
    for (const row of scene.walkable) expect(row).toHaveLength(EXPLORE_WALK_COLS)
    const parsed = exploreSceneSchema.parse(scene)
    expect(parsed.locationId).toBe("loc-harbor-docks")
  })

  it("loads harbor by location id and rejects unknown ids", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    expect(scene.region).toBe("harbor-estuary")
    expect(() => requireExploreSceneByLocationId("loc-not-a-place")).toThrow(/explore_unknown_location/)
  })

  it("indexes scenes from embedded locations (sidecar skipped when embedded)", () => {
    const { byLocationId } = loadAllExploreScenes({ locations: loadAuthoredLocations() })
    expect(byLocationId.get("loc-harbor-docks")).toBeDefined()
  })

  it("defaults scene exit turns to 1 and coerces legacy 0", () => {
    const exit = sceneExitSchema.parse({
      hotspotId: "hs-exit-test",
      to: "loc-other",
      exitKey: "loc-a->loc-b",
      label: "Other",
      arriveAt: { x: 0.5, y: 0.5 },
    })
    expect(exit.turns).toBe(1)
    expect(sceneExitSchema.parse({ ...exit, turns: 0 }).turns).toBe(1)
    expect(sceneExitSchema.parse({ ...exit, turns: 3 }).turns).toBe(3)
  })

  it("parseExploreState defaults an empty save", () => {
    expect(parseExploreState({})).toEqual({
      pos: {},
      shops: {},
      takenLoot: [],
      mode: "explore",
    })
  })
})