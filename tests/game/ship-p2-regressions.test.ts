import { describe, expect, it } from "vitest"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { portraitFallbackChain } from "@/components/bonds/cartoon-portrait"
import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { typedMapTravelDestination } from "@/lib/game/explore/map-travel-action"
import { resolveLocationId } from "@/lib/game/locations"
import { neighbors } from "@/lib/game/explore/travel-graph"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { savedScene } from "@/lib/game/saved-scene"
import { placeLabel } from "@/lib/game/place-label"
import { locationById } from "@/lib/game/locations"

const onDisk = (url: string) => existsSync(join(process.cwd(), "public", url.split("?")[0]!))

describe("ship preview P2 regressions", () => {
  it("maps scenario and squire portraits onto shipped art", () => {
    for (const id of ["scenario_sunken-court", "scenario-sunken-court"]) {
      const chain = portraitFallbackChain(id, "guarded")
      expect(chain.length).toBeGreaterThan(0)
      expect(chain.some((url) => url.includes("scenario"))).toBe(false)
      expect(chain.every(onDisk)).toBe(true)
      expect(onDisk(boardPortraitSrc(id, "neutral"))).toBe(true)
    }
    for (const id of ["companion_squire", "companion-squire"]) {
      const chain = portraitFallbackChain(id, "guarded")
      expect(chain.some((url) => url.includes("companion-squire") || url.includes("companion_squire"))).toBe(false)
      expect(chain.every(onDisk)).toBe(true)
      expect(onDisk(boardPortraitSrc(id, "neutral"))).toBe(true)
    }
  })

  it("refuses Rivervale map travel from Harbor before a turn, with the chapter lock reason", () => {
    expect(typedMapTravelDestination("I set out for Rivervale.")).toBe("Rivervale")
    const to = resolveLocationId("Rivervale")
    expect(to).toBe("loc_lantern_bridge")
    const from = "loc_harbor_docks"
    const memory = {}
    const state = readExploreTravelWorldState(memory, from as never)
    const result = resolveTravel({ from: from as never, to: to as never, mode: "walk" }, state, memory)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.refused).toBe("The road to the Lantern Bridge opens after you finish Chapter 2.")
    const edge = neighbors(from as never, memory).find((n) => n.to === to)
    expect(edge?.exit.lockedUntil).toBe("chapter_2_complete")
  })

  it("header location follows the explore board after a talk leaves the scene behind", () => {
    const memory = {
      scene: { where: "Tide Observatory" },
      world: { currentLocationId: "loc_harbor_docks", clock: { turnCount: 1 } },
      tideglass: { moves: ["talk"] },
      lastTurn: { capturedAt: "2026-12-30T00:00:00.000Z" },
    }
    const reader = savedScene(memory as never, "Tide Observatory", 1)
    const boardId = resolveExploreBoardLocationId(reader as never, "Tide Observatory")
    expect(boardId).toBe("loc_harbor_docks")
    const header = placeLabel(locationById(boardId!).stop ?? locationById(boardId!).name)
    expect(header).toBe("Harbor Docks")
    expect(placeLabel(reader.scene.where ?? "")).toBe("Tide Observatory")
  })

  it("keeps the phone location name and story choices clear of overlapping controls", () => {
    const css = readFileSync(join(process.cwd(), "components/game/play.module.css"), "utf8")
    expect(css).toMatch(/\.mastheadPlace \{[^}]*grid-area: place;[^}]*white-space: normal/)
    expect(css).toMatch(/@media \(max-width: 47\.99rem\) \{[\s\S]*\.composer \.write \{[\s\S]*position: static/)
    const board = readFileSync(join(process.cwd(), "components/game-board.tsx"), "utf8")
    expect(board).toContain("exploreLocationId")
    expect(board).toContain("locationById(exploreLocationId).stop")
    expect(board).toContain("EXPLORE_REFUSED:")
  })
})
