// @vitest-environment jsdom
import fs from "node:fs"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RegionMapView } from "@/components/explore/map/region-map-view"
import { buildChapterRecap } from "@/lib/game/chapter-recap"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { mapNodeDisplayLabel } from "@/lib/game/explore/map-node-label"
import { buildRegionMapModel } from "@/lib/game/explore/travel-graph"
import {
  commitHarborDoorArrivalInMemory,
  readExploreTravelWorldState,
} from "@/lib/game/explore/travel-resolve"
import { radialActionLabel } from "@/lib/game/explore/radial-actions"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import type { LocationId } from "@/lib/game/locations"

const docks = "loc_harbor_docks" as LocationId
const lark = "loc_lantern_lark" as LocationId

describe("tavern door sentences", () => {
  it.each([
    ["I go through Lantern & Lark.", "Harbor Docks"],
    ["I go through Lantern & Lark.", "loc_harbor_docks"],
    ["I go through Lantern & Lark.", "loc-harbor-docks"],
    ["I set out for Lantern & Lark.", "Harbor Docks"],
    ["I set out for The Lantern & Lark.", "loc-harbor-docks"],
    ["I enter the tavern.", "Lantern Quay"],
  ])("walks into the tavern for %s from %s", (action, current) => {
    const journey = harborDoorJourney(action, current)
    expect(journey?.to).toMatch(/Lantern/)
    expect(journey?.narration).toMatch(/Lamplight/)
  })

  it("walks back to the docks from the tavern door", () => {
    const journey = harborDoorJourney("I go through Harbor Docks.", "The Lantern & Lark")
    expect(journey?.to).toMatch(/Harbor Docks|Lantern Quay/)
  })

  it("does not treat a tavern mention as a door crossing", () => {
    expect(harborDoorJourney("I ask about the tavern.", "Harbor Docks")).toBeUndefined()
  })

  it("recognizes a door move that names the place already occupied", async () => {
    const { harborDoorAlreadyHere } = await import("@/lib/game/harbor-door")
    expect(harborDoorAlreadyHere("I go through Lantern & Lark.", "The Lantern & Lark")).toBe(true)
    expect(harborDoorAlreadyHere("I go through Lantern & Lark.", "Harbor Docks")).toBe(false)
  })
})

describe("map enter and tavern landmark", () => {
  let root: ReturnType<typeof createRoot>
  beforeEach(() => {
    vi.stubGlobal("React", React)
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    root = createRoot(document.body.appendChild(document.createElement("div")))
  })
  afterEach(async () => {
    await React.act(async () => root.unmount())
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  it("lets Enter move from the docks into the Lantern & Lark", async () => {
    const onEnter = vi.fn()
    const onTravelHere = vi.fn()
    const state = readExploreTravelWorldState({}, docks)
    await React.act(async () => {
      root.render(
        React.createElement(RegionMapView, {
          state,
          memory: {},
          selectedId: lark,
          onEnter,
          onTravelHere,
        }),
      )
    })
    const enter = Array.from(document.querySelectorAll("button")).find((button) =>
      /^Enter /.test(button.textContent ?? ""),
    )
    expect(enter?.textContent).toMatch(/Lantern/)
    await React.act(async () => {
      enter?.click()
    })
    expect(onEnter).toHaveBeenCalledWith(lark)
    expect(onTravelHere).not.toHaveBeenCalled()
  })

  it("wires map Enter and the Tavern landmark to travel instead of only closing", () => {
    const tool = fs.readFileSync("components/game/tool-panel-body.tsx", "utf8")
    expect(tool).not.toMatch(/onEnter=\{onClose\}/)
    expect(tool).toMatch(/onEnter=\{enterMapPlace\}/)
    expect(tool).toMatch(/onTravelHere\(destinationId\)/)
    expect(tool).toMatch(/travel=\{travelHarborStop\}/)
  })
})

describe("tavern map name after arrival", () => {
  it("keeps Lantern & Lark named after a hyphen-id arrival", () => {
    const arrived = commitHarborDoorArrivalInMemory(
      {
        world: { currentLocationId: "loc_harbor_docks" },
        scene: { where: "Harbor Docks" },
        places: ["Harbor Docks"],
      },
      "The Lantern & Lark",
    )
    const state = readExploreTravelWorldState(
      {
        ...arrived,
        world: {
          ...(arrived.world as Record<string, unknown>),
          currentLocationId: "loc-lantern-lark",
          discoveredLocationIds: ["loc-lantern-lark"],
        },
        placeVisits: { "loc-lantern-lark": { visits: 1 } },
      },
      "loc-lantern-lark" as LocationId,
    )
    const model = buildRegionMapModel("harbor_estuary", state, arrived)
    const node = model.nodes.find((row) => row.id === lark)
    expect(node?.state).toBe("current")
    expect(mapNodeDisplayLabel(node!.state, node!.label)).toBe("Lantern & Lark")
    expect(mapNodeDisplayLabel(node!.state, node!.label)).not.toBe("?")
  })
})

describe("recap last choice punctuation", () => {
  it("does not add a second period after Harbor Docks", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    memory.scene = { ...memory.scene, where: "Harbor Docks" }
    const recap = buildChapterRecap({
      memory,
      players: [{ id: "p1", character_name: "Mira", location: "Harbor Docks" }],
      events: [
        {
          event_type: "player_action",
          message: "**Mira:** I set out for Harbor Docks.",
          player_id: "p1",
        },
      ],
      focusPlayerId: "p1",
    })
    expect(recap.company).toContain("You last chose: I set out for Harbor Docks.")
    expect(recap.company).not.toContain("Harbor Docks..")
  })
})

describe("door action label", () => {
  it("keeps the door verb on one line", () => {
    const label = radialActionLabel("go_through")
    expect(label === "Enter" || label === "Go through").toBe(true)
    const css = fs.readFileSync("components/explore/explore-radial.module.css", "utf8")
    expect(css).toMatch(/white-space:\s*nowrap/)
    const stage = fs.readFileSync("components/explore/explore-stage.tsx", "utf8")
    expect(stage).toMatch(/whitespace-nowrap|whiteSpace:\s*[\"']nowrap[\"']/)
  })
})
