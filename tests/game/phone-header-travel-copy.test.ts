
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { GameHeader } from "@/components/game/game-header"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import { buildRegionMapModel } from "@/lib/game/explore/travel-graph"
import type { LocationId } from "@/lib/game/locations"

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8")

describe("phone header and travel refusal copy", () => {
  it("writes a complete sentence for every locked travel route", () => {
    const from = "loc_harbor_docks" as LocationId
    const to = "loc_lantern_bridge" as LocationId
    const state = readExploreTravelWorldState({}, from)
    const result = resolveTravel({ from, to, mode: "walk" }, state, {})
    expect(result).toEqual({
      ok: false,
      refused: "The road to the Lantern Bridge opens after you finish Chapter 2.",
    })
    expect(lockedTravelMessage(to, "chapter_9_complete")).toBe(
      "The road to the Lantern Bridge opens after you finish Chapter 9.",
    )
    for (const flag of ["ashbound_road_open", "q-sg-vault-shard:lyra-meeting", "secret_internal_flag"]) {
      const message = lockedTravelMessage(to, flag)
      expect(message).toBe("The road to the Lantern Bridge is not open yet. Continue your journey to find a way through.")
      expect(message).not.toContain(flag)
      expect(message).not.toMatch(/_/)
    }
    const model = buildRegionMapModel("harbor_estuary", state, {})
    const edge = model.edges.find((e) => e.from === from && e.to === to)
    expect(edge?.lockedReason).toBe("The road to the Lantern Bridge opens after you finish Chapter 2.")
  })

  it.each(["Harbor Docks", "Tide Observatory"])("shows the full %s name on a separate phone header row", (placeName) => {
    const noop = () => {}
    const html = renderToStaticMarkup(createElement(GameHeader, {
      sessionName: "Eldoria",
      currentPlayer: { character_name: "Lady Vesper", hit_points: 7, max_hit_points: 7, conditions: [] } as never,
      hpPercent: 100,
      leftSidebarOpen: false,
      mobileDrawerOpen: false,
      isExiting: false,
      onOpenSidebar: noop,
      onOpenMobileDrawer: noop,
      onSaveAndExit: noop,
      placeName,
      sceneView: "explore",
      onSceneView: noop,
      turnsLabel: "0/4",
      onTurnsPillClick: noop,
    }))
    expect(html).toContain("mastheadPlace")
    const place = html.indexOf(">" + placeName + "<")
    expect(place).toBeGreaterThan(html.indexOf('aria-label="Scene view"'))

    const css = read("components/game/play.module.css")
    const mobile = css.slice(css.indexOf("@media (max-width: 47.99rem)"))
    expect(mobile).toMatch(/grid-template-areas:\s*"status actions"\s*"place place"/)
    const rule = mobile.match(/\.mastheadPlace\s*\{([^}]*)\}/)?.[1] ?? ""
    expect(rule).toContain("grid-area: place")
    expect(rule).toContain("white-space: normal")
    expect(rule).not.toContain("ellipsis")
  })
})
