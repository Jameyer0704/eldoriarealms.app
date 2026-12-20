import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"

/**
 * world-design §2.0 — camera zoom on the 32px logical grid.
 * Mobile reference: zoom 1 → ~32 CSS px per logical tile (64px art @ 0.5 scale).
 */
export const LOGICAL_CAMERA_ZOOM_REFERENCE = 1

/** Mobile portrait (~390×844): ~12 × ~23 logical tiles visible. */
export const MOBILE_TILES_ACROSS = 12
export const MOBILE_TILES_TALL = 23

/** Desktop: ~20 × ~11 logical tiles visible. */
export const DESKTOP_TILES_ACROSS = 20
export const DESKTOP_TILES_TALL = 11

const DESKTOP_BREAKPOINT_CSS = 768

export function tilesAcrossForViewport(cssWidth: number): number {
  return cssWidth >= DESKTOP_BREAKPOINT_CSS ? DESKTOP_TILES_ACROSS : MOBILE_TILES_ACROSS
}

export function cameraZoomForViewport(cssWidth: number): number {
  const across = tilesAcrossForViewport(cssWidth)
  return (cssWidth / across / LOGICAL_TILE_PX) * LOGICAL_CAMERA_ZOOM_REFERENCE
}

/** User pinch / wheel multiplier on top of {@link cameraZoomForViewport} (world-design §2.0). */
export const CAMERA_USER_ZOOM_MIN = 0.75
export const CAMERA_USER_ZOOM_MAX = 1.5

export function clampCameraUserZoomMultiplier(multiplier: number): number {
  return Math.min(CAMERA_USER_ZOOM_MAX, Math.max(CAMERA_USER_ZOOM_MIN, multiplier))
}

export function cameraZoomWithUserMultiplier(baseZoom: number, userMultiplier: number): number {
  return baseZoom * clampCameraUserZoomMultiplier(userMultiplier)
}