import { MOBILE_VISIBLE_PLATE_WIDTH } from "@/lib/game/explore/plate-space"

export type NormPoint = { x: number; y: number }

/** Mobile portrait: plate is cover-height; camera tracks avatar with a 40% width dead zone. */
export function mobileCameraOffset(
  avatar: NormPoint,
  prevOffsetX: number,
  options: { reducedMotion: boolean; visibleWidth?: number; lerp?: number },
): number {
  const visibleW = options.visibleWidth ?? MOBILE_VISIBLE_PLATE_WIDTH
  const deadMin = 0.3
  const deadMax = 0.7
  let targetLeft = prevOffsetX
  const avatarInView = (avatar.x - prevOffsetX) / visibleW
  if (avatarInView < deadMin) {
    targetLeft = avatar.x - deadMin * visibleW
  } else if (avatarInView > deadMax) {
    targetLeft = avatar.x - deadMax * visibleW
  }
  targetLeft = clamp(targetLeft, 0, 1 - visibleW)
  if (options.reducedMotion) return targetLeft
  // The plate interpolates each step in CSS. A second easing pass here
  // would let the avatar outrun the viewport on long paths.
  const lerp = options.lerp ?? 1
  return prevOffsetX + (targetLeft - prevOffsetX) * lerp
}

export function desktopParallaxOffset(pointer: NormPoint | null, maxPx = 6): { x: number; y: number } {
  if (!pointer) return { x: 0, y: 0 }
  return {
    x: (pointer.x - 0.5) * 2 * maxPx,
    y: (pointer.y - 0.5) * 2 * maxPx,
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}
