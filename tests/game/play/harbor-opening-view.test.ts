import { describe, expect, it } from "vitest"
import { projectHarborOpeningView } from "@/lib/game/play/harbor-opening-view"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { applyStarterScenario, starterScenarioById } from "@/lib/game/starter-scenarios"
import { tideStart } from "@/lib/game/tideglass"
import { worldActorsFromScene, worldTimeOfDay } from "@/lib/game/play/world-stage-model"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { stageHotspotsFromScene } from "@/lib/game/play/stage-model"
import { savedScene } from "@/lib/game/saved-scene"

function harborSeed() {
  const memory = applyStarterScenario(
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    starterScenarioById("sunken-court")!,
  )
  memory.tideglass = tideStart()
  return memory
}

describe("harbor opening play view", () => {
  it("shows the authored dusk quay and Ysra while the court seed is still night", () => {
    const seeded = harborSeed()
    expect(seeded.scene.timeOfDay).toBe("night")
    const view = projectHarborOpeningView(savedScene(seeded, "Harbor Docks", 1), "Harbor Docks")
    expect(view.scene.timeOfDay).toBe("dusk")
    expect(view.clock).toEqual({ day: 1, time: "dusk" })
    expect(view.scene.present).toContain("Ysra Venn")

    const scene = getExploreSceneByLocationId("loc-harbor-docks")
    const talk = stageHotspotsFromScene({
      scene,
      memory: view as unknown as Record<string, unknown>,
      allowMature: false,
    }).talk
    expect(talk.some((row) => /ysra/i.test(row.npcId) || /ysra/i.test(row.name))).toBe(true)

    const actors = worldActorsFromScene({
      scene,
      playerName: "Mira Vale",
      talk,
      locationId: "loc_harbor_docks",
      present: view.scene.present,
      timeOfDay: view.scene.timeOfDay,
    })
    expect(actors.filter((row) => /ysra/i.test(row.id) || /ysra/i.test(row.displayName))).toHaveLength(1)
    expect(actors.filter((row) => /nerissa/i.test(row.id) || /nerissa/i.test(row.displayName))).toHaveLength(1)
    expect(worldTimeOfDay(view.scene.timeOfDay)).toBe("dusk")
  })

  it("still paints the quay cast when parse dropped an unused tideglass start", () => {
    const seeded = harborSeed()
    delete seeded.tideglass
    const view = projectHarborOpeningView(
      savedScene(seeded, "Llerivalen — the Sunken Court", 1),
      "Llerivalen — the Sunken Court",
      "Harbor Docks",
    )
    expect(view.scene.timeOfDay).toBe("dusk")
    expect(view.scene.present).toContain("Ysra Venn")
  })

  it("leaves the saved court night alone after the tide chapter moves", () => {
    const seeded = harborSeed()
    seeded.tideglass = { version: 1, moves: ["ferry"] }
    const view = projectHarborOpeningView(seeded, "Harbor Docks")
    expect(view.scene.timeOfDay).toBe("night")
    expect(view.scene.present).toEqual(seeded.scene.present)
  })
})
