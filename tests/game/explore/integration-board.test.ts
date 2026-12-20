import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { exploreLayerSrc } from "@/lib/game/explore/scene-layer-paths"
import { validateExploreLayerArtKeys } from "@/lib/game/explore/schema"
import { resolveLocationId } from "@/lib/game/locations"
import { harborStarterLocationIds } from "@/lib/world/regions/location-bridge"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("X-I board integration", () => {
  it("ships the mobile and full-size art for every playable Harbor scene", () => {
    const scenes = serializeExploreScenesPack()
    for (const id of harborStarterLocationIds()) {
      const { locationId, layers } = scenes[id]
      expect(validateExploreLayerArtKeys(locationId, layers)).toEqual([])
      for (const time of ["day", "dusk", "night"] as const) {
        const keys = [layers.midground[time], layers.foregroundByTime?.[time] ?? layers.foreground]
        if (layers.background) keys.push(layers.background[time])
        for (const key of keys) {
          expect(key, `${locationId} ${time}`).toBeTruthy()
          for (const mobile of [true, false]) {
            const src = exploreLayerSrc(key!, mobile)
            expect(fs.existsSync(path.join(process.cwd(), "public", src)), src).toBe(true)
          }
        }
      }
    }
  })

  it("opens the same Harbor scene on the play board and in the action resolver", () => {
    const id = resolveLocationId("Harbor Docks")!
    const scene = serializeExploreScenesPack()[id]
    expect(scene?.locationId).toBe("loc-harbor-docks")
    expect(getExploreSceneByLocationId(id)?.locationId).toBe(scene.locationId)
    expect(scene.hotspots.map((h) => h.id)).toEqual(
      getExploreSceneByLocationId(scene.locationId)?.hotspots.map((h) => h.id),
    )
  })

  it("mounts WorldView2D (with Explore fallback) on the play board when a scene exists", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/WorldView2D/)
    expect(board).toMatch(/ExploreBoardMount/)
    expect(board).toMatch(/exploreScenesByLocationId/)
    expect(board).toMatch(/submitExploreTurn/)
    expect(board).toMatch(/exploreAction/)
    expect(board).toMatch(/disabled=\{isSending \|\| isWaitingForRoll/)
  })

  it("passes explore scenes from the game page server loader", () => {
    expect(read("app/game/[sessionId]/page.tsx")).toMatch(/serializeExploreScenesPack/)
    expect(serializeExploreScenesPack().loc_moon_garden?.locationId).toBe("loc-moon-garden")
  })

  it("exposes explore mount from world-scene for living-scene integration", () => {
    const scene = read("components/game/world-scene.tsx")
    expect(scene).toMatch(/ExploreBoardMount/)
    expect(scene).toMatch(/exploreBand/)
  })

  it("wires exploreAction through the DM stream to sendPlayerAction", () => {
    expect(read("app/api/dm/stream/route.ts")).toMatch(/exploreTurn/)
    expect(read("lib/security/request-body.ts")).toMatch(/exploreAction/)
    expect(read("app/actions/game-engine-actions.ts")).toMatch(/exploreTurn/)
    expect(read("components/game/tool-panel-body.tsx")).toMatch(/RegionMapView/)
    expect(read("components/game-board.tsx")).toMatch(/buildMapTravelExploreRequest/)
    expect(read("lib/game/explore/dm-sentence.ts")).toMatch(/buildExploreCanonicalSentence/)
  })
})
