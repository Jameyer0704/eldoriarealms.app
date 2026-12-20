import { LOGICAL_TILE_PX, PHONE_REFERENCE_CSS_WIDTH } from "@/lib/world2d/constants"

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

/** Matches play.module.css `.worldChrome { max-width: 28rem }` story column. */
export const DESKTOP_STORY_CHROME_CSS_PX = 448

export function tilesAcrossForViewport(cssWidth: number): number {
  return cssWidth >= DESKTOP_BREAKPOINT_CSS ? DESKTOP_TILES_ACROSS : MOBILE_TILES_ACROSS
}

/** Usable world width when the story column overlays the right edge (desktop play shell). */
export function effectiveWorldViewportWidth(cssWidth: number): number {
  if (cssWidth < DESKTOP_BREAKPOINT_CSS) return cssWidth
  return Math.max(PHONE_REFERENCE_CSS_WIDTH, cssWidth - DESKTOP_STORY_CHROME_CSS_PX)
}

export function cameraZoomForViewport(cssWidth: number): number {
  const effective = effectiveWorldViewportWidth(cssWidth)
  const across = tilesAcrossForViewport(cssWidth)
  return (effective / across / LOGICAL_TILE_PX) * LOGICAL_CAMERA_ZOOM_REFERENCE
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

export const CAMERA_FOLLOW_LERP = 0.14
export const CAMERA_DEADZONE_WIDTH_TILES = 2.2
export const CAMERA_DEADZONE_HEIGHT_TILES = 1.6

export type CameraScroll = { scrollX: number; scrollY: number }

export function cameraDeadzonePx(): { width: number; height: number } {
  return {
    width: CAMERA_DEADZONE_WIDTH_TILES * LOGICAL_TILE_PX,
    height: CAMERA_DEADZONE_HEIGHT_TILES * LOGICAL_TILE_PX,
  }
}

export function clampCameraScroll(
  scrollX: number,
  scrollY: number,
  viewCssWidth: number,
  viewCssHeight: number,
  mapWidth: number,
  mapHeight: number,
  zoom: number,
): CameraScroll {
  const safeZoom = zoom <= 0 ? 1 : zoom
  const viewW = viewCssWidth / safeZoom
  const viewH = viewCssHeight / safeZoom
  const maxX = Math.max(0, mapWidth - viewW)
  const maxY = Math.max(0, mapHeight - viewH)
  const minX = mapWidth < viewW ? (mapWidth - viewW) / 2 : 0
  const minY = mapHeight < viewH ? (mapHeight - viewH) / 2 : 0
  return {
    scrollX: Math.min(maxX, Math.max(minX, scrollX)),
    scrollY: Math.min(maxY, Math.max(minY, scrollY)),
  }
}

export function followCameraWithDeadzone(args: {
  scrollX: number
  scrollY: number
  targetX: number
  targetY: number
  viewCssWidth: number
  viewCssHeight: number
  mapWidth: number
  mapHeight: number
  zoom: number
  lerp?: number
  deadzoneWidth?: number
  deadzoneHeight?: number
}): CameraScroll {
  const zoom = args.zoom <= 0 ? 1 : args.zoom
  const viewW = args.viewCssWidth / zoom
  const viewH = args.viewCssHeight / zoom
  const lerp = args.lerp ?? CAMERA_FOLLOW_LERP
  const deadzone = cameraDeadzonePx()
  const dzW = args.deadzoneWidth ?? deadzone.width
  const dzH = args.deadzoneHeight ?? deadzone.height

  const camCenterX = args.scrollX + viewW / 2
  const camCenterY = args.scrollY + viewH / 2
  let desiredCenterX = camCenterX
  let desiredCenterY = camCenterY

  const dx = args.targetX - camCenterX
  const dy = args.targetY - camCenterY
  if (dx > dzW / 2) desiredCenterX = args.targetX - dzW / 2
  else if (dx < -dzW / 2) desiredCenterX = args.targetX + dzW / 2
  if (dy > dzH / 2) desiredCenterY = args.targetY - dzH / 2
  else if (dy < -dzH / 2) desiredCenterY = args.targetY + dzH / 2

  const nextCenterX = camCenterX + (desiredCenterX - camCenterX) * lerp
  const nextCenterY = camCenterY + (desiredCenterY - camCenterY) * lerp
  return clampCameraScroll(
    nextCenterX - viewW / 2,
    nextCenterY - viewH / 2,
    args.viewCssWidth,
    args.viewCssHeight,
    args.mapWidth,
    args.mapHeight,
    zoom,
  )
}
