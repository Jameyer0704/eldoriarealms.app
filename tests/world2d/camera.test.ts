import { describe, expect, it } from "vitest"
import {
  CAMERA_USER_ZOOM_MAX,
  CAMERA_USER_ZOOM_MIN,
  cameraZoomForViewport,
  cameraZoomWithUserMultiplier,
  clampCameraUserZoomMultiplier,
} from "@/lib/world2d/camera"

describe("world2d camera zoom", () => {
  it("keeps mobile reference at ~12 tiles across", () => {
    const z = cameraZoomForViewport(390)
    expect(z).toBeCloseTo(390 / 12 / 32, 4)
  })

  it("clamps user pinch/wheel multiplier", () => {
    expect(clampCameraUserZoomMultiplier(0.5)).toBe(CAMERA_USER_ZOOM_MIN)
    expect(clampCameraUserZoomMultiplier(2)).toBe(CAMERA_USER_ZOOM_MAX)
    expect(cameraZoomWithUserMultiplier(1, 1.5)).toBe(1.5)
  })
})