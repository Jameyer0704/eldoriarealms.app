import { describe, expect, it } from "vitest"
import { combatLocationCandidates } from "@/lib/game/play/combat-location"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { enemyTemplateFromScene } from "@/lib/game/play/combat-bridge"

describe("combat location candidates", () => {
  it("finds the harbor encounter when the player row still names the court seed", () => {
    const memory = {
      world: { currentLocationId: "loc_harbor_docks" },
      scene: { where: "Harbor Docks" },
    }
    const ids = combatLocationCandidates(memory, "Llerivalen — the Sunken Court")
    const scene = ids.map((id) => getExploreSceneByLocationId(id)).find((row) => row?.combat?.enabled)
    expect(scene?.locationId).toBe("loc-harbor-docks")
    expect(enemyTemplateFromScene(scene, memory, 1)?.enemyId).toBe("dock-thug")
  })

  it("still recognizes Lantern Quay as the harbor docks", () => {
    const ids = combatLocationCandidates({}, "Lantern Quay")
    expect(ids.some((id) => id === "loc_harbor_docks" || id === "loc-harbor-docks")).toBe(true)
  })

  it("puts the harbor opening ahead of the court seed so Engage can start the dock fight", () => {
    const memory = {
      scene: { where: "Llerivalen — the Sunken Court", present: ["Seraphine DuMont"] },
      world: { currentLocationId: "loc_harbor_docks", clock: { day: 1, time: "night", turnCount: 0 } },
    }
    const ids = combatLocationCandidates(memory, "Llerivalen — the Sunken Court")
    const scene = ids.map((id) => getExploreSceneByLocationId(id)).find(Boolean)
    expect(scene?.locationId).toBe("loc-harbor-docks")
    expect(enemyTemplateFromScene(scene, memory, 1)?.enemyId).toBe("dock-thug")
  })
})
