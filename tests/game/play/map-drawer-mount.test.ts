import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { buildMapDrawerModel } from "@/lib/game/explore/map-drawer-model"
import { buildMapTravelExploreRequest } from "@/lib/game/explore/map-travel-action"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

describe("WS-6 map drawer mount", () => {
  it("builds the harbor chart with Rivervale locked before Chapter 2", () => {
    const model = buildMapDrawerModel({ version: 1, npcs: [], questFlags: {} }, "loc_harbor_docks")
    expect(model.currentLocationId).toBe("loc_harbor_docks")
    expect(model.locations.some((row) => row.id === "loc_lantern_lark")).toBe(true)
    expect(model.locks.some((row) => row.locationId === "loc_lantern_bridge")).toBe(true)
    expect(model.locks.find((row) => row.locationId === "loc_lantern_bridge")?.reason).toMatch(/Chapter 2/)
  })

  it("sends map travel through the authored explore turn", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")
    const built = buildMapTravelExploreRequest({
      sessionId: "11111111-1111-4111-8111-111111111111",
      fromLocationId: "loc_harbor_docks",
      toLocationId: "loc_lantern_lark",
      mode: "walk",
      clientTurn: 1,
      fromScene: scene,
    })
    expect(built.request.action.verb).toBe("travel")
    expect(built.request.action.target).toEqual({ kind: "location", id: "loc_lantern_lark" })
    expect(built.request.action.source).toBe("map")
  })

  it("mounts MapDrawer in the play map slot and wires onTravel to travelTo", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const slot = fs.readFileSync("components/play/map-drawer-slot.tsx", "utf8")
    const session = fs.readFileSync("hooks/use-play-session.ts", "utf8")
    expect(board).toMatch(/<MapDrawerSlot/)
    expect(board).toMatch(/onTravel=\{\(to\) => playSession\.travelTo\(to, "walk"\)\}/)
    expect(slot).toMatch(/from "@\/components\/explore\/map"/)
    expect(slot).toMatch(/<MapDrawer/)
    expect(slot).toMatch(/mapSlot/)
    const css = fs.readFileSync("components/play/play.module.css", "utf8")
    expect(css).toMatch(/\.mapSlot[\s\S]*height:\s*100%/)
    expect(session).toMatch(/buildMapTravelExploreRequest/)
    expect(session).toMatch(/verb|travelTo/)
  })
})
