import { describe, expect, it } from "vitest"

import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { mobileCameraOffset } from "@/lib/game/explore/explore-camera"
import {
  plateToMobileViewport,
  pointVisibleInMobileCrop,
  sceneFocal,
} from "@/lib/game/explore/plate-space"

describe("explore plate-space (mobile crop)", () => {
  const harbor = () => requireExploreSceneByLocationId("loc-harbor-docks")

  it("tracks the middle 40% of the visible band and stops at the plate edges", () => {
    const camera = (x: number) =>
      mobileCameraOffset({ x, y: 0.6 }, 0.2, { reducedMotion: true, visibleWidth: 0.5 })
    expect(camera(0.4)).toBeCloseTo(0.2)
    expect(camera(0.6)).toBeCloseTo(0.25)
    expect(camera(0)).toBe(0)
    expect(camera(1)).toBeCloseTo(0.5)
  })

  it("keeps a center-plate hotspot on screen after crop", () => {
    const scene = harbor()
    const focal = sceneFocal(scene)
    const shrine = scene.hotspots.find((h) => h.id === "hs-exit-nerissa-reef-shrine")!
    expect(pointVisibleInMobileCrop(shrine.standAt, focal)).toBe(true)

    const viewport = plateToMobileViewport(shrine.standAt, focal)
    expect(viewport.x).toBeGreaterThan(0.2)
    expect(viewport.x).toBeLessThan(0.8)
    expect(viewport.y).toBeGreaterThan(0)
    expect(viewport.y).toBeLessThan(1)
  })

  it("drops a far-left edge hotspot outside the mobile crop", () => {
    const scene = harbor()
    const focal = sceneFocal(scene)
    const market = scene.hotspots.find((h) => h.id === "hs-exit-lantern-lark")!
    expect(market.shape.kind).toBe("rect")
    if (market.shape.kind !== "rect") throw new Error("expected rect")
    expect(pointVisibleInMobileCrop({ x: market.shape.x, y: market.shape.y }, focal)).toBe(false)
  })
})
