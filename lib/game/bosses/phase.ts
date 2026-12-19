import type { BossPhaseMode } from "./types"

export const PHASE_THRESHOLDS_TWO: readonly number[] = [1, 0.5]
export const PHASE_THRESHOLDS_THREE: readonly number[] = [1, 0.66, 0.33]

export function phaseThresholds(mode: BossPhaseMode): readonly number[] {
  return mode === 2 ? PHASE_THRESHOLDS_TWO : PHASE_THRESHOLDS_THREE
}

export function hpRatio(hpCurrent: number, hpMax: number): number {
  if (hpMax <= 0) return 0
  return Math.max(0, Math.min(1, hpCurrent / hpMax))
}

/** Active phase number from current HP (engine contract §0). */
export function phaseFromHp(
  hpCurrent: number,
  hpMax: number,
  mode: BossPhaseMode,
): 1 | 2 | 3 {
  if (hpMax <= 0) return 1
  if (mode === 2) {
    return hpCurrent > hpMax / 2 ? 1 : 2
  }
  const atTwoThirds = (hpMax * 2) / 3
  const atOneThird = hpMax / 3
  if (hpCurrent > atTwoThirds) return 1
  if (hpCurrent > atOneThird) return 2
  return 3
}

export function maxPhaseForMode(mode: BossPhaseMode): 2 | 3 {
  return mode === 2 ? 2 : 3
}

export interface PhaseTransition {
  fromPhase: 1 | 2 | 3
  toPhase: 1 | 2 | 3
  hpBefore: number
  hpAfter: number
  /** UI event for Lyra boss animation layer. */
  uiEvent: "boss_phase_change"
}

/** Detect a phase drop when HP crosses a threshold (inclusive at spec breakpoints). */
export function detectPhaseTransition(
  hpBefore: number,
  hpAfter: number,
  hpMax: number,
  mode: BossPhaseMode,
): PhaseTransition | null {
  const from = phaseFromHp(hpBefore, hpMax, mode)
  const to = phaseFromHp(hpAfter, hpMax, mode)
  if (from === to) return null
  return {
    fromPhase: from,
    toPhase: to,
    hpBefore,
    hpAfter,
    uiEvent: "boss_phase_change",
  }
}

/** HP boundaries in absolute points (for narrator blocks). */
export function phaseBreakpointHp(
  phase: 1 | 2 | 3,
  hpMax: number,
  mode: BossPhaseMode,
): number | null {
  if (mode === 2) {
    if (phase === 1) return hpMax
    return Math.floor(hpMax * 0.5)
  }
  if (phase === 1) return hpMax
  if (phase === 2) return Math.floor(hpMax * 0.66)
  if (phase === 3) return Math.floor(hpMax * 0.33)
  return null
}

export function phaseProgress(
  hpCurrent: number,
  hpMax: number,
  phase: 1 | 2 | 3,
  mode: BossPhaseMode,
): number {
  const r = hpRatio(hpCurrent, hpMax)
  const thresholds = phaseThresholds(mode)
  const idx = phase - 1
  const ceiling = thresholds[idx] ?? 1
  const floor = thresholds[idx + 1] ?? 0
  if (ceiling <= floor) return r
  const span = ceiling - floor
  const within = Math.min(ceiling, Math.max(floor, r)) - floor
  return Math.max(0, Math.min(1, within / span))
}