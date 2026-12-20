import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { resolveLocationId } from "@/lib/game/locations"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("X-I board integration", () => {
  it("mounts ExploreBoardMount on the play board when a scene exists", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/ExploreBoardMount/)
    expect(board).toMatch(/exploreScenesByLocationId/)
    expect(board).toMatch(/submitExploreTurn/)
    expect(board).toMatch(/exploreAction/)
    expect(board).toMatch(/disabled=\{isSending \|\| isWaitingForRoll/)
  })

  it("passes explore scenes from the game page server loader", () => {
    expect(read("app/game/[sessionId]/page.tsx")).toMatch(/serializeExploreScenesPack/)
    const scenes = serializeExploreScenesPack()
    const id = resolveLocationId("Lantern Quay")!
    expect(Object.keys(scenes)).toEqual([id])
    expect(scenes[id].locationId).toBe("loc-harbor-docks")
    expect(scenes[id].hotspots.find((h) => h.id === "hs-tide-register")?.standAt).toEqual({ x: 0.2, y: 0.64 })
    expect(requireExploreSceneByLocationId(id)).toBe(requireExploreSceneByLocationId(scenes[id].locationId))
    expect(serializeExploreScenesPack()[id]).toBe(scenes[id])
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