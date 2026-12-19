import { describe, expect, it } from "vitest"

import { applyHotspotOverlay, loadHotspotOverlay } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { isWalkableCell, normToWalkCell } from "@/lib/game/explore/schema"

describe("harbor hotspot overlays", () => {
  it("loads plate-traced overlay for Harbor Docks", () => {
    const overlay = loadHotspotOverlay("loc-harbor-docks")
    expect(overlay?.hotspots["hs-tide-register"]?.standAt).toEqual({ x: 0.2, y: 0.64 })
  })

  it("keeps overlay standAt points on walkable cells", () => {
    const base = requireExploreSceneByLocationId("loc-harbor-docks")
    const overlay = loadHotspotOverlay("loc-harbor-docks")!
    const merged = applyHotspotOverlay(base, overlay)
    for (const h of merged.hotspots) {
      const { row, col } = normToWalkCell(h.standAt.x, h.standAt.y)
      expect(isWalkableCell(merged.walkable, row, col)).toBe(true)
    }
    const def = merged.spawns.default
    const spawnCell = normToWalkCell(def.x, def.y)
    expect(isWalkableCell(merged.walkable, spawnCell.row, spawnCell.col)).toBe(true)
  })
})