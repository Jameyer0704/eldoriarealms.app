import type { ExploreScene } from "@/lib/game/explore/schema"

/** Plate art is authored at 16:9; mobile uses a 9:16 center crop (object-fit cover). */
export const PLATE_ASPECT = 16 / 9
export const MOBILE_VIEW_ASPECT = 9 / 16

/** Normalized width of the plate visible on mobile portrait after cover crop. */
export const MOBILE_VISIBLE_PLATE_WIDTH = MOBILE_VIEW_ASPECT / PLATE_ASPECT

export type NormalizedPoint = { x: number; y: number }

export function sceneFocal(scene: ExploreScene): NormalizedPoint {
  return scene.focal ?? { x: 0.5, y: 0.55 }
}

export function mobileCropWindow(focal: NormalizedPoint): { left: number; top: number; width: number; height: number } {
  const width = MOBILE_VISIBLE_PLATE_WIDTH
  const height = 1
  const left = clamp(focal.x - width / 2, 0, 1 - width)
  const top = clamp(focal.y - height / 2, 0, 1 - height)
  return { left, top, width, height }
}

export function pointVisibleInMobileCrop(pt: NormalizedPoint, focal: NormalizedPoint): boolean {
  const { left, top, width, height } = mobileCropWindow(focal)
  return pt.x >= left && pt.x <= left + width && pt.y >= top && pt.y <= top + height
}

/** Map plate-normalized coords into mobile viewport fractions (0–1). */
export function plateToMobileViewport(pt: NormalizedPoint, focal: NormalizedPoint): NormalizedPoint {
  const { left, top, width, height } = mobileCropWindow(focal)
  return {
    x: clamp((pt.x - left) / width, 0, 1),
    y: clamp((pt.y - top) / height, 0, 1),
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}