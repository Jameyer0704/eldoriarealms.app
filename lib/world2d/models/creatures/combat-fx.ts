/**
 * Visual-only hit flash and knockback helpers for combat to call.
 * Pure functions: no renderer, no combat rules, no gore.
 */
import type { HitFlashSample, KnockbackSample } from "./types"

export const HIT_FLASH_TINT = 0xfff4d6
export const HIT_FLASH_DURATION_MS = 140
export const KNOCKBACK_DURATION_MS = 160
export const KNOCKBACK_DISTANCE_PX = 10

export function hitFlashSample(elapsedMs: number, durationMs = HIT_FLASH_DURATION_MS): HitFlashSample {
  if (elapsedMs < 0) return { tint: HIT_FLASH_TINT, alpha: 1, done: false }
  if (elapsedMs >= durationMs) return { tint: 0xffffff, alpha: 1, done: true }
  const t = elapsedMs / durationMs
  const pulse = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55
  return { tint: HIT_FLASH_TINT, alpha: 0.72 + 0.28 * (1 - pulse), done: false }
}

export function knockbackSample(
  from: { x: number; y: number },
  to: { x: number; y: number },
  elapsedMs: number,
  distancePx = KNOCKBACK_DISTANCE_PX,
  durationMs = KNOCKBACK_DURATION_MS,
): KnockbackSample {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const nx = dx / len
  const ny = dy / len
  if (elapsedMs >= durationMs) return { dx: 0, dy: 0, done: true }
  const t = Math.max(0, elapsedMs) / durationMs
  const ease = 1 - (1 - t) * (1 - t)
  const mag = distancePx * (1 - ease)
  return { dx: nx * mag, dy: ny * mag, done: false }
}
