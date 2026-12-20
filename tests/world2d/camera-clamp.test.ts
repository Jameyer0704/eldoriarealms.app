import { describe, expect, it } from "vitest"
import {
  CAMERA_USER_ZOOM_MAX,
  CAMERA_USER_ZOOM_MIN,
  cameraZoomForViewport,
  clampCameraScroll,
  clampCameraUserZoomMultiplier,
  followCameraWithDeadzone,
} from "@/lib/world2d/camera"

describe("world2d camera clamp and follow", () => {
  it("clamps scroll so the view stays inside the map", () => {
    const clamped = clampCameraScroll(-40, 900, 390, 844, 96 * 32, 54 * 32, 1)
    expect(clamped.scrollX).toBe(0)
    expect(clamped.scrollY).toBe(54 * 32 - 844)
  })

  it("keeps user zoom inside 0.75-1.5x", () => {
    expect(clampCameraUserZoomMultiplier(0.2)).toBe(CAMERA_USER_ZOOM_MIN)
    expect(clampCameraUserZoomMultiplier(4)).toBe(CAMERA_USER_ZOOM_MAX)
  })

  it("shows about 12 tiles on a 390-wide phone", () => {
    expect(cameraZoomForViewport(390)).toBeCloseTo(390 / 12 / 32, 4)
  })

  it("lerps toward the player after leaving the deadzone and stays clamped", () => {
    const next = followCameraWithDeadzone({
      scrollX: 0,
      scrollY: 0,
      targetX: 800,
      targetY: 600,
      viewCssWidth: 390,
      viewCssHeight: 844,
      mapWidth: 96 * 32,
      mapHeight: 54 * 32,
      zoom: 1,
      lerp: 1,
    })
    expect(next.scrollX).toBeGreaterThan(0)
    expect(next.scrollX).toBeLessThanOrEqual(96 * 32 - 390)
    expect(next.scrollY).toBeGreaterThanOrEqual(0)
    expect(next.scrollY).toBeLessThanOrEqual(Math.max(0, 54 * 32 - 844))
  })
})
