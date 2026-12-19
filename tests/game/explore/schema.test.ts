import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { loadExploreScenesFromDir, requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS, exploreSceneSchema, validateExploreScene } from "@/lib/game/explore/schema"

describe("explore schema", () => {
  it("validates the shipped Harbor Docks sidecar", () => {
    const batchPath = path.join(process.cwd(), "content/eldoria/explore/batch-01-harbor.json")
    const raw = JSON.parse(readFileSync(batchPath, "utf8")) as unknown[]
    expect(raw).toHaveLength(1)
    const parsed = exploreSceneSchema.parse(raw[0])
    expect(validateExploreScene(parsed)).toEqual([])
    expect(parsed.walkable).toHaveLength(EXPLORE_WALK_ROWS)
    for (const row of parsed.walkable) expect(row).toHaveLength(EXPLORE_WALK_COLS)
  })

  it("loads harbor by location id and rejects unknown ids", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    expect(scene.region).toBe("harbor-estuary")
    expect(() => requireExploreSceneByLocationId("loc-not-a-place")).toThrow(/explore_unknown_location/)
  })

  it("indexes scenes from the explore content directory", () => {
    const { byLocationId } = loadExploreScenesFromDir()
    expect(byLocationId.get("loc-harbor-docks")).toBeDefined()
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