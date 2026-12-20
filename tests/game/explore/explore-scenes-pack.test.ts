import { expect, it, vi } from "vitest"
import { resolveLocationId } from "@/lib/game/locations"
import * as loader from "@/lib/game/explore/load-scenes"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"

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

it("keeps the original story view available if optional scene content cannot load", () => {
  const load = vi.spyOn(loader, "getExploreSceneByLocationId").mockImplementation(() => {
    throw new Error("explore_scene_invalid:fixture")
  })
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    expect(serializeExploreScenesPack()).toEqual({})
    expect(log).toHaveBeenCalledOnce()
  } finally {
    load.mockRestore()
    log.mockRestore()
  }
})
