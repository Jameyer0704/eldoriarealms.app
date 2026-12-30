import { describe, expect, it } from "vitest"
import { exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { exploreDoorTravelDestinationForScene } from "@/lib/game/explore/explore-door-arrival"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { confirmMapArrivalInMemory } from "@/lib/game/explore/travel-resolve"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { narrationRefusesTravel, requestedStop } from "@/lib/game/world-view"
import fs from "node:fs"

describe("explore door arrival commit", () => {
  it("resolves Lantern & Lark from Harbor Docks door travel", () => {
    const docks = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
    const exit = docks.exits.find((row) => /lantern/i.test(String(row.to)))
    expect(exit).toBeDefined()
    const req = exploreActionRequestSchema.parse({
      action: {
        id: "act-1",
        sessionId: "sess",
        source: "radial",
        verb: "travel",
        target: { kind: "door", id: exit!.hotspotId },
        clientTurn: 0,
      },
      locationId: docks.locationId,
    })
    const destination = exploreDoorTravelDestinationForScene(req, docks)
    expect(destination).toBeTruthy()
    const memory = confirmMapArrivalInMemory({ scene: { where: "Harbor Docks" } }, destination!)
    expect((memory.world as { currentLocationId: string }).currentLocationId).toBe(destination)
    expect(memory.scene).toMatchObject({ where: expect.stringMatching(/Lantern/i) })
    expect(
      resolveExploreBoardLocationId(memory, "Harbor Docks"),
    ).toBe(destination)
  })

  it("treats go-through and set-out door hints as tavern travel", () => {
    expect(requestedStop("I go through Lantern & Lark.")).toBe("tavern")
    expect(harborDoorJourney("I set out for Lantern & Lark.", "Harbor Docks")?.to).toMatch(/Lantern/)
    const stale = {
      world: { currentLocationId: "loc_harbor_docks" },
      scene: { where: "The Lantern & Lark" },
    }
    // A fresh Harbor save is still seeded on the docks, so the arrival scene wins.
    expect(resolveExploreBoardLocationId(stale, "The Lantern & Lark")).toBe("loc_lantern_lark")
    expect(
      resolveExploreBoardLocationId(
        { ...stale, lastTurn: { capturedAt: "turn-1" } },
        "The Lantern & Lark",
      ),
    ).toBe("loc_harbor_docks")
    const arrived = confirmMapArrivalInMemory(stale, "loc_lantern_lark")
    expect(resolveExploreBoardLocationId(arrived, "The Lantern & Lark")).toBe("loc_lantern_lark")
  })

  it("does not treat a successful entry as refused travel", () => {
    expect(narrationRefusesTravel("You cannot enter; the guard turns you back.")).toBe(true)
    expect(narrationRefusesTravel("You push through the door of the Lantern & Lark.")).toBe(false)
    expect(narrationRefusesTravel("You cannot help but smile as you step inside.")).toBe(false)
  })

  it("keeps a catalog-reward write on the post-arrival memory snapshot", () => {
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/await saveArrival\(tx\)[\s\S]*arrivedMemory/)
    expect(engine).toMatch(/narrationRefusesTravel/)
  })
})
