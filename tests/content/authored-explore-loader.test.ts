import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { loadAuthoredLocations } from "@/lib/content/authored"
import {
  clearExploreSceneCache,
  getExploreSceneByLocationId,
  loadAllExploreScenes,
  loadExploreScenesFromDir,
} from "@/lib/game/explore/load-scenes"

const tempDirs: string[] = []

afterEach(() => {
  clearExploreSceneCache()
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe("authored explore loader", () => {
  it("loads Harbor Docks explore from Sage-embedded locations (sidecar optional)", () => {
    clearExploreSceneCache()
    expect(getExploreSceneByLocationId("loc-harbor-docks")?.rating).toBe("pg13")
    const { byLocationId } = loadAllExploreScenes({ locations: loadAuthoredLocations() })
    expect(byLocationId.get("loc-harbor-docks")).toBeDefined()
  })

  it("does not change Sage location batch loading", () => {
    const locations = loadAuthoredLocations()
    expect(locations.some((l) => l.id === "loc-harbor-docks")).toBe(true)
  })

  it("rejects invalid explore batches in a temp directory", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eldoria-explore-"))
    tempDirs.push(dir)
    fs.writeFileSync(
      path.join(dir, "batch-99-bad.json"),
      JSON.stringify([
        {
          schema: 1,
          locationId: "loc-broken",
          region: "test",
          layers: { midground: { day: "x" } },
          walkable: ["."],
          spawns: { default: { x: 0.5, y: 0.5 } },
          hotspots: [],
          npcSpawns: [],
          exits: [],
          rating: "pg13",
        },
      ]),
    )
    expect(() => loadExploreScenesFromDir(dir)).toThrow(/explore_scene_invalid|explore_scene_validation/)
  })
})