// @vitest-environment jsdom
import fs from "node:fs"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RegionMapView } from "@/components/explore/map/region-map-view"
import { WorldRegionsMap } from "@/components/explore/map/world-regions-map"
import { mapNodeDisplayLabel, mapNodeLabelPlacement, mapNodeStateLabel } from "@/lib/game/explore/map-node-label"
import { buildRegionMapModel } from "@/lib/game/explore/travel-graph"
import { readExploreTravelWorldState } from "@/lib/game/explore/travel-resolve"
import type { LocationId } from "@/lib/game/locations"

const docks = "loc_harbor_docks" as LocationId
const lark = "loc_lantern_lark" as LocationId

describe("guest map labels and travel discovery", () => {
  it("shows a known place name instead of a question mark", () => {
    expect(mapNodeDisplayLabel("rumored", "Lantern & Lark")).toBe("Lantern & Lark")
    expect(mapNodeDisplayLabel("discovered", "Moon Garden")).toBe("Moon Garden")
    expect(mapNodeDisplayLabel("undiscovered", "Salt Market")).toBe("Undiscovered")
    expect(mapNodeStateLabel("rumored")).toBe("Undiscovered")
    expect(mapNodeStateLabel("current")).toBe("You are here")
  })

  it("keeps edge place names inside the chart", () => {
    expect(mapNodeLabelPlacement(0.15, 0.21)).toBe("start")
    expect(mapNodeLabelPlacement(0.08, 0.45)).toBe("start")
    expect(mapNodeLabelPlacement(0.82, 0.63)).toBe("end")
    expect(mapNodeLabelPlacement(0.5, 0.08)).toBe("start")
    expect(mapNodeLabelPlacement(0.18, 0.68)).toBe("start")
    expect(mapNodeLabelPlacement(0.38, 0.78)).toBe("above")
  })

  it("keeps a visited tavern discovered when the save used the hyphen id", () => {
    const memory = {
      world: { discoveredLocationIds: ["loc-lantern-lark"] },
      placeVisits: { "loc-lantern-lark": { visits: 1 } },
      places: ["The Lantern & Lark"],
    }
    const state = readExploreTravelWorldState(memory, docks)
    expect(state.discoveredLocationIds.has(lark)).toBe(true)
    expect(state.placeVisits.get(lark)?.visits).toBe(1)
    const model = buildRegionMapModel("harbor_estuary", state, memory)
    expect(model.nodes.find((node) => node.id === lark)?.state).toBe("discovered")
    const labels = model.nodes
      .filter((node) => node.state !== "undiscovered")
      .map((node) => mapNodeDisplayLabel(node.state, node.label))
    expect(labels.some((label) => label === "?")).toBe(false)
    expect(labels).toContain("Lantern & Lark")
  })
})

describe("region map enter and legend", () => {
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

  it("names nearby places, explains the legend, and Enter reports the arrival", async () => {
    const onEnter = vi.fn()
    const state = readExploreTravelWorldState({}, docks)
    await React.act(async () => {
      root.render(
        React.createElement(RegionMapView, {
          state,
          memory: {},
          onEnter,
        }),
      )
    })
    const labels = Array.from(document.querySelectorAll("button span")).map((node) => node.textContent)
    expect(labels).toContain("Lantern & Lark")
    expect(labels).not.toContain("?")
    const legend = document.querySelector('[aria-label="Map legend"]')
    expect(legend?.textContent).toMatch(/Current location/)
    expect(legend?.textContent).toMatch(/Open/)
    expect(legend?.textContent).toMatch(/Locked/)
    expect(legend?.textContent).toMatch(/Undiscovered/)
    expect(legend?.querySelectorAll("[data-legend-swatch]")).toHaveLength(4)
    const enter = Array.from(document.querySelectorAll("button")).find((button) =>
      button.textContent?.startsWith("Enter "),
    )
    expect(enter?.textContent).toBe("Enter Harbor Docks")
    await React.act(async () => {
      enter?.click()
    })
    expect(onEnter).toHaveBeenCalledWith(docks)
    expect(document.body.textContent).toContain("Entering Harbor Docks.")
  })

  it("shows the same small legend on the world map", async () => {
    const state = readExploreTravelWorldState({}, docks)
    await React.act(async () => {
      root.render(
        React.createElement(WorldRegionsMap, {
          state,
          gate: { questFlags: [], reachedRegions: ["harbor_estuary"] },
        }),
      )
    })
    const legend = document.querySelector('[aria-label="Map legend"]')
    expect(legend?.textContent).toContain("Current location")
    expect(legend?.textContent).toContain("Open")
    expect(legend?.textContent).toContain("Locked")
    expect(legend?.textContent).toContain("Undiscovered")
    expect(legend?.querySelectorAll("[data-legend-swatch]")).toHaveLength(4)
  })
})

describe("travel panel reachability markup", () => {
  it("puts harbor destinations ahead of the tall region map", () => {
    const delegate = fs.readFileSync("components/game/board-tool-panels.tsx", "utf8")
    expect(delegate).toMatch(/min-h-0 flex-1 flex-col/)
    const tool = fs.readFileSync("components/game/tool-panel-body.tsx", "utf8")
    const guideAt = tool.indexOf('part="destinations"')
    const mapAt = tool.indexOf("<RegionMapView")
    expect(guideAt).toBeGreaterThan(0)
    expect(mapAt).toBeGreaterThan(guideAt)
    const css = fs.readFileSync("components/explore/map/region-map.module.css", "utf8")
    expect(css).toMatch(/height:\s*148px/)
    const stage = fs.readFileSync("components/explore/explore-stage.tsx", "utf8")
    expect(stage).toMatch(/Reading \$\{placeTitle\}/)
    expect(stage).toMatch(/Exploring \$\{placeTitle\}/)
    expect(stage).toMatch(/hidden=\{viewMode === "read"\}/)
  })
})
