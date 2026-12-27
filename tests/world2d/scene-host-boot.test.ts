import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const src = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d scene host boot and persist", () => {
  it("boots Phaser once per region and keeps proximity out of boot deps", () => {
    expect(src).toMatch(/\}, \[regionId, mapBootKey\]\)/)
    expect(src).not.toMatch(/\[regionId, runInteract/)
    expect(src).toContain("nearHotspotRef")
    expect(src).toContain("WORLD2D_NEAR_HOTSPOT_EVENT")
    expect(src).toContain("createWorld2dPersistScheduler")
    expect(src).toContain("@/lib/world2d/location-id")
    expect(src).not.toContain("@/lib/world2d/player/location-id")
    expect(src).not.toContain("@/lib/game/location-id")
    expect(src).toContain("bindWorld2dTypingGuard")
    expect(src).toContain("keyboardFromHeldKeys")
    expect(src).toContain("shouldIgnoreWorld2dHotkeys")
  })

  it("does not persist or revalidate from the Phaser update loop", () => {
    expect(src).not.toContain("patchExploreState")
    expect(src).not.toContain("revalidatePath")
    expect(src).toContain("persistWorld2dPosition")
    expect(src).toContain("persistNoteRef.current")
    expect(src).toContain("persistNowRef.current")
    expect(src).toContain("deps.persistNote")
  })

  it("does not rebuild Phaser when storyMemory changes", () => {
    expect(src).toMatch(/\}, \[regionId, mapBootKey\]\)/)
    expect(src).not.toMatch(/\[regionId,[^\]]*storyMemory/)
    expect(src).not.toMatch(/\}, \[[^\]]*storyMemory/)
  })

  it("guards secondary pointers and collides the player with the map collision layer", () => {
    expect(src).toContain("addPointer")
    expect(src).not.toMatch(/input\.pointer2\.isDown/)
    expect(src).toContain('map.getLayerIndex("collision")')
    expect(src).toContain("setCollisionByExclusion")
    expect(src).toContain("physics.add.collider")
  })

  it("collides with the Tiled collision layer, animates water, and y-sorts buildings", () => {
    expect(src).toContain("region.collision")
    expect(src).toContain("collectAnimatedTileCells")
    expect(src).toContain("YSORT_TILE_LAYERS")
    expect(src).not.toContain("mapContract.collision ?? region.collision")
  })

  it("places NPCs, doors, and warps from mapObjectPositions", () => {
    expect(src).toContain("desiredActorMarkersFromMap")
    expect(src).toContain("mapObjectPositions")
    expect(src).toContain("findDoorForInteract")
    expect(src).not.toContain("spawnFromSceneNorm")
  })

  it("reads Shift as run and keeps travel disarmed until the player leaves the warp", () => {
    expect(src).toContain("shiftKey")
    expect(src).toContain("setRunning")
    expect(src).toContain("warpArmed")
    expect(src).toContain("Arm travel only after leaving that tile")
  })
})


