import type { BossTelegraph, TelegraphShape } from "./types"

export const TELEGRAPH_MIN_MS = 600
export const TELEGRAPH_MAX_MS = 1200
export const PHASE_TRANSITION_MS = 900

/** batch-07 H13: telegraph duration never under 600ms or over 1200ms. */
export function normalizeTelegraphDuration(ms: number): number {
  return Math.min(TELEGRAPH_MAX_MS, Math.max(TELEGRAPH_MIN_MS, ms))
}

export function isValidTelegraphDuration(ms: number): boolean {
  return ms >= TELEGRAPH_MIN_MS && ms <= TELEGRAPH_MAX_MS
}

export function telegraphCssDuration(telegraph: BossTelegraph): string {
  return `${normalizeTelegraphDuration(telegraph.durationMs)}ms`
}

/** SVG overlay hint for batch-07 shapes. */
export function telegraphShapeIcon(shape: TelegraphShape): string {
  switch (shape) {
    case "line":
      return "slash"
    case "circle":
      return "slam"
    case "cone":
      return "breath"
    case "full":
      return "!"
    default:
      return "slash"
  }
}

export interface TelegraphTick {
  telegraphId: string
  elapsedMs: number
  remainingMs: number
  progress: number
  complete: boolean
}

export function advanceTelegraph(
  telegraph: BossTelegraph,
  elapsedMs: number,
): TelegraphTick {
  const total = normalizeTelegraphDuration(telegraph.durationMs)
  const clamped = Math.max(0, elapsedMs)
  const remaining = Math.max(0, total - clamped)
  return {
    telegraphId: telegraph.id,
    elapsedMs: clamped,
    remainingMs: remaining,
    progress: Math.min(1, clamped / total),
    complete: clamped >= total,
  }
}

/** Reduced motion: static outline only (batch-07). */
export function telegraphMotionClass(reducedMotion: boolean): string {
  return reducedMotion ? "el-telegraph-static" : "el-telegraph-animated"
}