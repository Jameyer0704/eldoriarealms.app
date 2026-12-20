import { describe, expect, it } from "vitest"
import {
  findDoorAt,
  parseMapObjects,
  persistedPositionAfterTransition,
  planDoorTransition,
  savePatchAfterTransition,
} from "@/lib/world2d/player/transitions"

describe("world2d door and travel transitions", () => {
  const objects = parseMapObjects([
    {
      type: "spawn",
      x: 100,
      y: 80,
      properties: [{ name: "id", value: "from:loc-harbor-docks" }],
    },
    {
      class: "door",
      name: "lark",
      x: 40,
      y: 40,
      width: 32,
      height: 32,
      properties: [
        { name: "target_map", value: "rivervale.tmj" },
        { name: "target_spawn", value: "from:loc-harbor-docks" },
        { name: "locked", value: false },
        { name: "label", value: "Lantern Bridge" },
      ],
    },
    {
      type: "travel",
      x: 200,
      y: 10,
      width: 32,
      height: 32,
      properties: [
        { name: "target_map", value: "harbor_estuary" },
        { name: "target_spawn", value: "default" },
        { name: "label", value: "Harbor ferry" },
      ],
    },
  ])

  it("parses spawn, door, and travel objects", () => {
    expect(objects.spawns[0]?.id).toBe("from:loc-harbor-docks")
    expect(objects.doors.map((d) => d.kind)).toEqual(["door", "travel"])
    expect(findDoorAt(objects.doors, 50, 50)?.label).toBe("Lantern Bridge")
  })

  it("plans a fade load at target_spawn", () => {
    const plan = planDoorTransition(objects.doors[0]!)
    expect(plan).toMatchObject({
      targetMap: "rivervale",
      targetSpawn: "from:loc-harbor-docks",
      targetUrl: "/world/maps/rivervale.tmj",
      regionId: "rivervale",
      locked: false,
    })
  })

  it("writes the destination into the existing world2d save shape", () => {
    const pos = persistedPositionAfterTransition({
      currentRegionId: "harbor_estuary",
      targetMap: "rivervale",
      tileX: 48,
      tileY: 33,
      facing: "down",
    })
    expect(pos).toEqual({
      regionId: "rivervale",
      tileX: 48,
      tileY: 33,
      facing: "down",
    })
    expect(savePatchAfterTransition(pos)).toEqual({ world2d: pos })
  })
})
