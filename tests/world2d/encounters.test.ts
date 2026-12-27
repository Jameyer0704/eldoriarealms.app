import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import {
  encounterAtTile,
  encounterSeed,
  encounterTriggersFromExploreScenes,
  parseEncounterTriggersFromMap,
  rollLocalEncounter,
} from "@/lib/world2d/encounters"
import { LOCAL_ENCOUNTER_CONFIG } from "@/lib/world2d/encounters/config"
import { PLAYER_SPAWN_CONFIG } from "@/lib/world2d/spawn/config"
import { getRegionJson } from "@/lib/world2d/region-loader"
import { hashSeed } from "@/lib/world2d/spawn/rng"
import type { SpawnMapJson } from "@/lib/world2d/spawn"

describe("world2d local encounter triggers", () => {
  it("keeps encounter config and RNG separate from player spawn", () => {
    expect(LOCAL_ENCOUNTER_CONFIG.seedPrefix).not.toContain("spawn")
    expect(PLAYER_SPAWN_CONFIG).not.toHaveProperty("seedPrefix")
    expect(encounterSeed("sess", "dock-thug")).toBe(
      hashSeed(`${LOCAL_ENCOUNTER_CONFIG.seedPrefix}sess:dock-thug`),
    )
    expect(encounterSeed("sess", "dock-thug")).not.toBe(hashSeed("world2d-spawn:sess"))
    expect(rollLocalEncounter("sess", "dock-thug")).toBe(rollLocalEncounter("sess", "dock-thug"))
  })

  it("reads map encounter objects without using spawn keys", () => {
    const map: SpawnMapJson = {
      width: 4,
      height: 4,
      tilewidth: 32,
      layers: [
        {
          name: "objects",
          type: "objectgroup",
          objects: [
            { name: "thug-ambush", type: "encounter", x: 48, y: 48, properties: [{ name: "enemyId", value: "dock-thug" }] },
            { name: "spawn-default", type: "spawn", x: 16, y: 16 },
          ],
        },
      ],
    }
    expect(parseEncounterTriggersFromMap(map, "harbor_estuary")).toEqual([
      {
        id: "thug-ambush",
        enemyId: "dock-thug",
        tileX: 1,
        tileY: 1,
        regionId: "harbor_estuary",
      },
    ])
  })

  it("maps the harbor dock-thug explore spawn onto the estuary grid", () => {
    const region = getRegionJson("harbor_estuary")
    const triggers = encounterTriggersFromExploreScenes(
      "harbor_estuary",
      region.chunks,
      serializeExploreScenesPack(),
    )
    const thug = triggers.find((trigger) => trigger.enemyId === "dock-thug")
    // Packed Harbor docks scene: enemy at (0.0781, 0.75) → chunk (1,1) tile (34, 31).
    expect(thug).toMatchObject({ tileX: 34, tileY: 31, regionId: "harbor_estuary" })
    expect(encounterAtTile(triggers, 34, 31)?.enemyId).toBe("dock-thug")
    expect(encounterAtTile(triggers, 45, 28)).toBeNull()
  })
})
