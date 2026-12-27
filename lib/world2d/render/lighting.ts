export type World2dTimeOfDay = "dawn" | "morning" | "afternoon" | "dusk" | "night"

export type World2dTint = {
  time: World2dTimeOfDay
  color: number
  alpha: number
}

const TINTS: Record<World2dTimeOfDay, World2dTint> = {
  dawn: { time: "dawn", color: 0xf0c2a0, alpha: 0.16 },
  morning: { time: "morning", color: 0xfff1d6, alpha: 0.05 },
  afternoon: { time: "afternoon", color: 0xffffff, alpha: 0 },
  dusk: { time: "dusk", color: 0xc46a62, alpha: 0.28 },
  night: { time: "night", color: 0x1c2748, alpha: 0.46 },
}

export const WORLD2D_TINT_OVERLAY_KEY = "world2d-tod-tint"
/**
 * Above the ground (0), decor (1) and hidden collision (2) layers, but below
 * every y-sorted sprite, y-sorted building/prop footprint, fog (40) and the
 * roof/canopy "above" layer (100 000). The tint is a normal-blend colour wash,
 * so drawing it over figures lifted dark sprite pixels toward the tint colour
 * (dusk 0xc46a62 at 0.28: rendered ~= 0.72*source + (55, 30, 27)).
 */
export const WORLD2D_TINT_DEPTH = 2.5

export function normalizeWorld2dTimeOfDay(raw: unknown): World2dTimeOfDay {
  const value = String(raw ?? "")
    .trim()
    .toLowerCase()
  if (value === "dawn" || value === "morning" || value === "afternoon" || value === "dusk" || value === "night") {
    return value
  }
  if (value.includes("dawn") || value.includes("sunrise")) return "dawn"
  if (value.includes("morning")) return "morning"
  if (value.includes("dusk") || value.includes("evening") || value.includes("sunset")) return "dusk"
  if (value.includes("night") || value.includes("midnight")) return "night"
  return "afternoon"
}

export function tintForTimeOfDay(raw: unknown): World2dTint {
  return TINTS[normalizeWorld2dTimeOfDay(raw)]
}

type TintOverlayLike = {
  setFillStyle?: (color: number, alpha?: number) => unknown
  setScrollFactor?: (x: number, y?: number) => unknown
  setDepth?: (depth: number) => unknown
  setPosition?: (x: number, y: number) => unknown
  setSize?: (width: number, height: number) => unknown
  setVisible?: (visible: boolean) => unknown
  fillColor?: number
  fillAlpha?: number
  width?: number
  height?: number
}

type TintSceneLike = {
  add?: {
    rectangle?: (
      x: number,
      y: number,
      width: number,
      height: number,
      color: number,
      alpha: number,
    ) => TintOverlayLike
  }
  cameras?: { main?: { width: number; height: number } }
  scale?: { width: number; height: number }
  data?: { set?: (key: string, value: unknown) => unknown; get?: (key: string) => unknown }
  registry?: { set?: (key: string, value: unknown) => unknown }
}

const overlays = new WeakMap<object, TintOverlayLike>()

function overlaySize(scene: TintSceneLike): { width: number; height: number } {
  const cam = scene.cameras?.main
  return {
    width: Math.max(1, cam?.width ?? scene.scale?.width ?? 1),
    height: Math.max(1, cam?.height ?? scene.scale?.height ?? 1),
  }
}

/**
 * Day/night tint overlay. WORLD and the scene host call this; it does not own
 * ambient particles or fog.
 */
export function setTimeOfDayTint(scene: TintSceneLike, time: unknown): World2dTint {
  const tint = tintForTimeOfDay(time)
  scene.data?.set?.("timeOfDay", tint.time)
  scene.registry?.set?.("timeOfDay", tint.time)
  const size = overlaySize(scene)
  let overlay = overlays.get(scene)
  if (!overlay && scene.add?.rectangle) {
    overlay = scene.add.rectangle(size.width / 2, size.height / 2, size.width, size.height, tint.color, tint.alpha)
    overlay.setScrollFactor?.(0)
    overlay.setDepth?.(WORLD2D_TINT_DEPTH)
    overlays.set(scene, overlay)
  }
  overlay?.setFillStyle?.(tint.color, tint.alpha)
  overlay?.setSize?.(size.width, size.height)
  overlay?.setPosition?.(size.width / 2, size.height / 2)
  overlay?.setVisible?.(tint.alpha > 0)
  overlay?.setDepth?.(WORLD2D_TINT_DEPTH)
  return tint
}

export function resizeTimeOfDayTint(scene: TintSceneLike): void {
  const overlay = overlays.get(scene)
  if (!overlay) return
  const size = overlaySize(scene)
  overlay.setSize?.(size.width, size.height)
  overlay.setPosition?.(size.width / 2, size.height / 2)
}
