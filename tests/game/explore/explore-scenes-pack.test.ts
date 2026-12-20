import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, expect, it, onTestFinished, vi } from "vitest"
import * as authored from "@/lib/content/authored"
import { LOCATIONS, resolveLocationId } from "@/lib/game/locations"
import * as loader from "@/lib/game/explore/load-scenes"
import * as overlays from "@/lib/game/explore/hotspot-overlays"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS } from "@/lib/game/explore/schema"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"

afterEach(() => {
  vi.restoreAllMocks()
  loader.clearExploreSceneCache()
})

// Point the real validators and cold cache at a private synthetic catalog.
function syntheticRooms(
  change: (rows: authored.LocationRecord[]) => unknown[] = (rows) => rows,
  sidecar: unknown[] = [],
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "eldoria-rooms-"))
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }))
  const exploreDir = path.join(root, "explore")
  fs.mkdirSync(exploreDir)
  fs.mkdirSync(path.join(root, "locations"))
  const rooms = LOCATIONS.map(({ id }): authored.LocationRecord => {
    const locationId = id.replaceAll("_", "-")
    return {
      id: locationId,
      name: id,
      kind: "room",
      region: "test",
      description: "Test room",
      rating: "pg13",
      explore: {
        schema: 1,
        locationId,
        region: "test",
        rating: "pg13",
        layers: { midground: { day: "test" } },
        walkable: Array(EXPLORE_WALK_ROWS).fill(".".repeat(EXPLORE_WALK_COLS)),
        spawns: { default: { x: 0.5, y: 0.5 } },
        hotspots: [],
        npcSpawns: [],
        exits: [],
      },
    }
  })
  fs.writeFileSync(path.join(root, "locations", "rooms.json"), JSON.stringify(change(rooms)))
  fs.writeFileSync(path.join(exploreDir, "batch-01-test.json"), JSON.stringify(sidecar))
  const read = authored.loadAuthoredLocations
  vi.spyOn(authored, "loadAuthoredLocations").mockImplementation((options) =>
    read({ ...options, contentRoot: root }),
  )
  const get = loader.getExploreSceneByLocationId
  const lookup = (id: string) => get(id, { exploreDir })
  vi.spyOn(loader, "getExploreSceneByLocationId").mockImplementation(lookup)
  vi.spyOn(overlays, "sceneForRenderer").mockImplementation((scene) => scene)
  return { lookup, exploreDir }
}

function expectOnlyGardenMissing() {
  const pack = serializeExploreScenesPack()
  expect(pack.loc_moon_garden).toBeUndefined()
  expect(pack.loc_harbor_docks?.locationId).toBe("loc-harbor-docks")
  expect(pack.loc_tide_observatory?.locationId).toBe("loc-tide-observatory")
  expect(pack.loc_salt_archive?.locationId).toBe("loc-salt-archive")
  expect(Object.keys(pack)).toEqual(
    LOCATIONS.map(({ id }) => id).filter((id) => id !== "loc_moon_garden"),
  )
}

it("loads the authored Harbor board for the game route and applies the renderer overlay", () => {
  const scenes = serializeExploreScenesPack()
  const harbor = scenes[resolveLocationId("Harbor Docks")!]
  expect(harbor.layers.midground.day).toBe("location-harbor-docks-day-mid")
  expect(harbor.spawns.default).toEqual({ x: 0.42, y: 0.66 })
  expect(harbor.hotspots.find((h) => h.id === "hs-tide-register")?.standAt).toEqual({
    x: 0.2,
    y: 0.64,
  })
  expect(scenes[resolveLocationId("Tide Observatory")!]?.locationId).toBe("loc-tide-observatory")
})

it("uses the same authored scene for map travel and radial actions", () => {
  const scene = loader.getExploreSceneByLocationId("loc_harbor_docks")
  expect(scene?.locationId).toBe("loc-harbor-docks")
  expect(scene).toBe(loader.getExploreSceneByLocationId("loc-harbor-docks"))
})

it("keeps all later rooms when a middle lookup throws", () => {
  const { lookup } = syntheticRooms()
  vi.spyOn(loader, "getExploreSceneByLocationId").mockImplementation((id) => {
    if (id === "loc_moon_garden") throw new Error("missing asset")
    return lookup(id)
  })
  vi.spyOn(console, "error").mockImplementation(() => {})
  expectOnlyGardenMissing()
})

it("keeps all later rooms when rendering a middle room throws", () => {
  syntheticRooms()
  vi.spyOn(overlays, "sceneForRenderer").mockImplementation((scene) => {
    if (scene.locationId === "loc-moon-garden") throw new Error("broken overlay")
    return scene
  })
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  expectOnlyGardenMissing()
  expect(JSON.stringify(log.mock.calls)).toContain("loc_moon_garden")
})

it("keeps all later rooms when a malformed embedded scene is found during cache initialization", () => {
  const { exploreDir } = syntheticRooms((rows) =>
    rows.map((row) =>
      row.id === "loc-moon-garden" ? { ...row, explore: { locationId: row.id } } : row,
    ),
  )
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() =>
    loader.loadAllExploreScenes({ locations: authored.loadAuthoredLocations(), exploreDir }),
  ).toThrow(/explore_scene_invalid/)
  expectOnlyGardenMissing()
  expect(loader.getExploreSceneByLocationId("loc-salt-archive")?.locationId).toBe(
    "loc-salt-archive",
  )
  expect(loader.getExploreSceneByLocationId("loc-moon-garden")).toBeUndefined()
  expect(log).toHaveBeenCalledOnce()
})

it("keeps all later rooms when a room is genuinely absent from both sources", () => {
  syntheticRooms((rows) => rows.filter((row) => row.id !== "loc-moon-garden"))
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  expectOnlyGardenMissing()
  expect(loader.getExploreSceneByLocationId("loc-moon-garden")).toBeUndefined()
  expect(log).not.toHaveBeenCalled()
})

it("keeps later rooms even if the containing location record is malformed", () => {
  syntheticRooms((rows) =>
    rows.map((row) => (row.id === "loc-moon-garden" ? { ...row, name: undefined } : row)),
  )
  vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() => authored.loadAuthoredLocations()).toThrow(/Validation failed/)
  expectOnlyGardenMissing()
})

it("does not let a rejected legacy Harbor sidecar take later rooms down with it", () => {
  syntheticRooms(
    (rows) => rows.filter((row) => row.id !== "loc-harbor-docks"),
    [{ locationId: "loc-harbor-docks" }],
  )
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const pack = serializeExploreScenesPack()
  expect(pack.loc_harbor_docks).toBeUndefined()
  expect(pack.loc_moon_garden?.locationId).toBe("loc-moon-garden")
  expect(pack.loc_salt_archive?.locationId).toBe("loc-salt-archive")
  expect(log).toHaveBeenCalledOnce()
})

it("keeps the original story view available if optional scene content cannot load", () => {
  vi.spyOn(loader, "getExploreSceneByLocationId").mockImplementation(() => {
    throw new Error("explore_scene_invalid:fixture")
  })
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(serializeExploreScenesPack()).toEqual({})
  expect(log).toHaveBeenCalledOnce()
})
