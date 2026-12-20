import { describe, expect, it } from "vitest"
import { exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { exploreDoorTravelDestinationForScene } from "@/lib/game/explore/explore-door-arrival"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { confirmMapArrivalInMemory } from "@/lib/game/explore/travel-resolve"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { requestedStop } from "@/lib/game/world-view"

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
    expect(resolveExploreBoardLocationId(stale, "The Lantern & Lark")).toBe("loc_harbor_docks")
    const arrived = confirmMapArrivalInMemory(stale, "loc_lantern_lark")
    expect(resolveExploreBoardLocationId(arrived, "The Lantern & Lark")).toBe("loc_lantern_lark")
  })
})
