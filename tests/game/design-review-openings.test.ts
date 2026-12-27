import { describe, expect, it } from "vitest"
import { arrivals, firstPort } from "@/lib/game/arrival"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { resolveActiveExploreScene } from "@/lib/game/explore/sync-board-scene"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { resolveLocationId } from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"
import { getOpeningChoices, portOpenings } from "@/lib/game/port-openings"
import { savedScene } from "@/lib/game/saved-scene"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { tideStart } from "@/lib/game/tideglass"

function freshHarborSave() {
  const memory = createEmptyStoryMemory({
    pronouns: "they/them",
    loveInterest: "anyone",
    start: "harbor",
  })
  memory.tideglass = tideStart()
  memory.starterScenarioId = "sunken-court"
  return hydrateCanonFields(memory)
}

function sceneStub(locationId: string): ExploreScene {
  return { locationId } as ExploreScene
}

describe("new game place agreement", () => {
  it("keeps the plate, opening heading, and map on the Tide Observatory arrival", () => {
    const port = firstPort("wizard", "high-elf")
    expect(port).toBe("tower")
    const arrival = arrivals[port].location
    expect(placeLabel(arrival)).toBe("Tide Observatory")

    const saved = freshHarborSave()
    expect(saved.world?.currentLocationId).toBe("loc_harbor_docks")
    const reader = savedScene(saved, arrival, 1)
    const boardId = resolveExploreBoardLocationId(
      reader as unknown as Record<string, unknown>,
      arrival,
    )
    const mapId = resolveLocationId(reader.scene.where)
    const heading = placeLabel(arrival)

    expect(boardId).toBe("loc_tide_observatory")
    expect(mapId).toBe("loc_tide_observatory")
    expect(heading).toBe("Tide Observatory")
    expect(placeLabel(reader.scene.where)).toBe(heading)
    expect(
      resolveExploreBoardLocationId(saved as unknown as Record<string, unknown>, arrival),
    ).toBe("loc_tide_observatory")
  })

  it("still lets a confirmed world location win after travel", () => {
    const saved = freshHarborSave()
    saved.world = {
      ...saved.world!,
      currentLocationId: "loc_lantern_lark",
      clock: { ...saved.world!.clock, turnCount: 1 },
    }
    const reader = savedScene(saved, "Tide Observatory", 1)
    expect(
      resolveExploreBoardLocationId(reader as unknown as Record<string, unknown>, "Tide Observatory"),
    ).toBe("loc_lantern_lark")
  })

  it("shows the arrival scene on the explore board before the first turn", () => {
    const saved = freshHarborSave()
    const reader = savedScene(saved, "Tide Observatory", 1)
    const docks = sceneStub("loc_harbor_docks")
    const observatory = sceneStub("loc_tide_observatory")
    const active = resolveActiveExploreScene(
      docks,
      reader as unknown as Record<string, unknown>,
      {
        loc_harbor_docks: docks,
        loc_tide_observatory: observatory,
      },
      null,
    )
    expect(active.locationId).toBe("loc_tide_observatory")
  })
})

describe("getOpeningChoices", () => {
  it("returns the three authored tower ideas", () => {
    expect(getOpeningChoices("tower")).toEqual([
      "Ring the warning bell",
      "Check the lens for a trick",
      "Run down to the pier",
    ])
    expect(getOpeningChoices("tower")).toEqual([...portOpenings.tower.ideas])
  })

  it("accepts the opening location name and id", () => {
    expect(getOpeningChoices("Tide Observatory")).toEqual([...portOpenings.tower.ideas])
    expect(getOpeningChoices("loc-tide-observatory")).toEqual([...portOpenings.tower.ideas])
    expect(getOpeningChoices("Lantern Quay")).toEqual([...portOpenings.quay.ideas])
    expect(getOpeningChoices("Harbor Docks")).toEqual([...portOpenings.quay.ideas])
  })

  it("returns no choices for an unknown opening", () => {
    expect(getOpeningChoices("not-a-port")).toEqual([])
  })
})
