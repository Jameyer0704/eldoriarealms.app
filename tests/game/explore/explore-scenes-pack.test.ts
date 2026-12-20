import { afterEach, describe, expect, it, vi } from "vitest"

import { clearExploreSceneCache } from "@/lib/game/explore/load-scenes"
import * as loadScenes from "@/lib/game/explore/load-scenes"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"

afterEach(() => {
  clearExploreSceneCache()
  vi.restoreAllMocks()
})

describe("serializeExploreScenesPack", () => {
  it("does not throw on current repo content and returns the full authored catalog", () => {
    const pack = serializeExploreScenesPack()
    const sceneCount = Object.keys(pack).length
    expect(sceneCount).toBeGreaterThan(8)
    expect(pack["loc-harbor-docks"]).toBeDefined()
  })

  it("returns an empty pack when scene loading fails", () => {
    vi.spyOn(loadScenes, "loadAllExploreScenes").mockImplementation(() => {
      throw new Error("explore_scene_validation:batch-01-harbor.json")
    })
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {})

    const pack = serializeExploreScenesPack()

    expect(pack).toEqual({})
    expect(errSpy).toHaveBeenCalled()
  })
})