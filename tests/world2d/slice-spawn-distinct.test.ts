import { describe, expect, it } from "vitest"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { enemySpawnCells } from "@/lib/game/explore/combat-encounters"
import { defaultPlayerCellForScene } from "@/lib/game/explore/combat-start"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { buildSceneMapFromPack, loadSliceRegion } from "@/lib/world2d/region-loader"
import { REGION_HUB_EXPLORE_LOCATION } from "@/lib/world2d/region-slice"

describe("slice player spawn vs dock-thug encounter", () => {
  it("keeps the Harbor player spawn distinct from the dock-thug encounter spawn", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")
    expect(scene).toBeTruthy()
    const player = defaultPlayerCellForScene(scene!)
    const thug = enemySpawnCells(scene!).find((spawn) => spawn.enemyId === "dock-thug")
    expect(thug).toBeTruthy()
    expect(player).not.toEqual(thug!.cell)

    const region = loadSliceRegion(
      "harbor_estuary",
      buildSceneMapFromPack(serializeExploreScenesPack()),
    )
    expect(region.spawns.default).toEqual({ tileX: 45, tileY: 28 })
    expect(REGION_HUB_EXPLORE_LOCATION.harbor_estuary).toBe("loc-harbor-docks")
    expect(region.spawns.default).not.toEqual({ tileX: thug!.cell.col, tileY: thug!.cell.row })
  })
})
