import { describe, expect, it } from "vitest"
import { loadAuthoredLocations, KNOWN_ONE_WAY_LOCATION_EDGES } from "@/lib/content/authored"
import { filterHotspotsForView } from "@/lib/game/explore/conditions"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { neighbors, shortestTravelPath } from "@/lib/game/explore/travel-graph"
import type { LocationId } from "@/lib/game/locations"

function location(id: string) {
  const row = loadAuthoredLocations().find((entry) => entry.id === id)
  if (!row) throw new Error(`missing ${id}`)
  return row as typeof row & {
    connection_ids?: string[]
    connections?: { to: string; locked_until?: string }[]
  }
}

describe("approved world rulings", () => {
  it("locks Harbor and Rivervale both ways until chapter_2_complete", () => {
    const docks = location("loc-harbor-docks")
    const bridge = location("loc-lantern-bridge")
    expect(docks.connections?.find((edge) => edge.to === "loc-lantern-bridge")?.locked_until).toBe(
      "chapter_2_complete",
    )
    expect(bridge.connections?.find((edge) => edge.to === "loc-harbor-docks")?.locked_until).toBe(
      "chapter_2_complete",
    )

    const docksExit = requireExploreSceneByLocationId("loc-harbor-docks").exits.find(
      (exit) => exit.to === "loc-lantern-bridge",
    )
    const bridgeExit = requireExploreSceneByLocationId("loc-lantern-bridge").exits.find(
      (exit) => exit.to === "loc-harbor-docks",
    )
    expect(docksExit?.lockedUntil).toBe("chapter_2_complete")
    expect(bridgeExit?.lockedUntil).toBe("chapter_2_complete")

    expect(shortestTravelPath("loc_harbor_docks", "loc_lantern_bridge" as LocationId, {})).toBeNull()
    expect(
      shortestTravelPath("loc_lantern_bridge" as LocationId, "loc_harbor_docks", {
        questFlags: { chapter_2_complete: true },
      })?.path,
    ).toEqual(["loc_lantern_bridge", "loc_harbor_docks"])
  })

  it("makes the north road two-way and locks it until sera_invitation", () => {
    const bridge = location("loc-lantern-bridge")
    const court = location("loc-sunken-court")
    expect(bridge.connection_ids).toContain("loc-sunken-court")
    expect(court.connection_ids).toContain("loc-lantern-bridge")
    expect(bridge.connections?.find((edge) => edge.to === "loc-sunken-court")?.locked_until).toBe(
      "sera_invitation",
    )
    expect(court.connections?.find((edge) => edge.to === "loc-lantern-bridge")?.locked_until).toBe(
      "sera_invitation",
    )

    const toCourt = requireExploreSceneByLocationId("loc-lantern-bridge").exits.find(
      (exit) => exit.to === "loc-sunken-court",
    )
    const toBridge = requireExploreSceneByLocationId("loc-sunken-court").exits.find(
      (exit) => exit.to === "loc-lantern-bridge",
    )
    expect(toCourt?.lockedUntil).toBe("sera_invitation")
    expect(toBridge?.lockedUntil).toBe("sera_invitation")

    expect(KNOWN_ONE_WAY_LOCATION_EDGES.has("loc-sunken-court->loc-lantern-bridge")).toBe(false)
    expect(KNOWN_ONE_WAY_LOCATION_EDGES.has("loc-rivervale->loc-harbor-docks")).toBe(false)
  })

  it("spawns Ysra in the Moon Garden at night from bond spark", () => {
    const scene = requireExploreSceneByLocationId("loc-moon-garden")
    const spawn = scene.npcSpawns.find((row) => row.npcId === "ysra-venn")
    expect(spawn?.schedule?.night).toBeTruthy()
    expect(spawn?.schedule?.dusk ?? null).toBeNull()

    const visible = (stage: string, time: "night" | "dusk") =>
      filterHotspotsForView(scene, {
        time,
        allowMature: false,
        questFlags: {},
        inventoryItemIds: new Set(),
        bondStages: { "ysra-venn": stage },
      }).some((hotspot) => hotspot.id === "hs-npc-ysra-venn")

    expect(visible("friend", "night")).toBe(false)
    expect(visible("spark", "night")).toBe(true)
    expect(visible("beloved", "night")).toBe(true)
    expect(visible("spark", "dusk")).toBe(false)
  })

  it("keeps the Harbor bridge neighbor listed while the lock is closed", () => {
    const exits = neighbors("loc_harbor_docks", {}).map((edge) => edge.to)
    expect(exits).toContain("loc_lantern_bridge")
    const locked = neighbors("loc_harbor_docks", {}).find((edge) => edge.to === "loc_lantern_bridge")
    expect(locked?.exit.lockedUntil).toBe("chapter_2_complete")
  })
})
