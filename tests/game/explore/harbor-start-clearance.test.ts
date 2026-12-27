import { describe, expect, it } from "vitest"

import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { isWalkableCell, normToWalkCell } from "@/lib/game/explore/schema"
import {
  EXPLORE_NPC_DISPLAY_HEIGHT_PX,
  EXPLORE_PLAYER_DISPLAY_HEIGHT_PX,
  exploreStartClearsNpcs,
  resolveExploreStart,
} from "@/lib/game/explore/start-clearance"
import {
  EXPLORE_NPC_DISPLAY_HEIGHT_PX as RENDERED_NPC_HEIGHT_PX,
  EXPLORE_PLAYER_DISPLAY_HEIGHT_PX as RENDERED_PLAYER_HEIGHT_PX,
} from "@/lib/game/explore/sprite-display"

/** Overlay start that QA saw stacked on Orren during a fresh /dev/explore load. */
const OLD_HARBOR_START = { x: 0.42, y: 0.66 }

describe("Harbor Docks explore start clearance", () => {
  const harbor = () => sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))

  it("rejects the old Harbor start that stacks the player on Orren", () => {
    const scene = harbor()
    expect(exploreStartClearsNpcs(scene, OLD_HARBOR_START)).toBe(false)
    expect(scene.spawns.default).not.toEqual(OLD_HARBOR_START)
  })

  it("starts the player a sprite footprint plus one tile clear of every Harbor NPC", () => {
    const scene = harbor()
    expect(scene.npcSpawns.length).toBeGreaterThan(0)
    expect(exploreStartClearsNpcs(scene, scene.spawns.default)).toBe(true)

    const cell = normToWalkCell(scene.spawns.default.x, scene.spawns.default.y)
    expect(isWalkableCell(scene.walkable, cell.row, cell.col)).toBe(true)
  })

  it("still clears every Harbor NPC when the sprites are larger", () => {
    const scene = harbor()
    const larger = { playerHeightPx: 84, npcHeightPx: 78 }
    const start = resolveExploreStart(scene, OLD_HARBOR_START, larger)
    expect(exploreStartClearsNpcs(scene, start, larger)).toBe(true)

    const cell = normToWalkCell(start.x, start.y)
    expect(isWalkableCell(scene.walkable, cell.row, cell.col)).toBe(true)
  })

  it("reads the same sprite heights the explore renderer draws", () => {
    expect(EXPLORE_PLAYER_DISPLAY_HEIGHT_PX).toBe(RENDERED_PLAYER_HEIGHT_PX)
    expect(EXPLORE_NPC_DISPLAY_HEIGHT_PX).toBe(RENDERED_NPC_HEIGHT_PX)
  })

  it("keeps the Harbor start clear of Orren at Lyra sizes 112 and 104", () => {
    const scene = harbor()
    const lyra = { playerHeightPx: 112, npcHeightPx: 104 }
    const round3Start = { x: 0.265625, y: 0.5833333333333334 }
    expect(exploreStartClearsNpcs(scene, round3Start, lyra)).toBe(false)
    expect(exploreStartClearsNpcs(scene, scene.spawns.default, lyra)).toBe(true)

    const cell = normToWalkCell(scene.spawns.default.x, scene.spawns.default.y)
    expect(isWalkableCell(scene.walkable, cell.row, cell.col)).toBe(true)
  })
})
