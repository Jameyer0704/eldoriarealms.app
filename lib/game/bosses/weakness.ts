import type { BossPhaseDef, BossWeakness, PlayerStance } from "./types"

export interface CounterAttempt {
  stance: PlayerStance
  usedDuetSpellId?: string
  skillCheckPassed?: boolean
}

export interface CounterResult {
  matched: boolean
  weakness?: BossWeakness
  narrativeHint: string
}

export function weaknessesForPhase(phase: BossPhaseDef): BossWeakness[] {
  return phase.weaknesses ?? []
}

export function resolveCounter(
  phase: BossPhaseDef,
  attempt: CounterAttempt,
): CounterResult {
  for (const w of phase.weaknesses) {
    if (attempt.stance && w.counterStances.includes(attempt.stance)) {
      return {
        matched: true,
        weakness: w,
        narrativeHint: w.counterHint,
      }
    }
    if (
      attempt.usedDuetSpellId &&
      w.duetSpellId &&
      attempt.usedDuetSpellId === w.duetSpellId
    ) {
      return {
        matched: true,
        weakness: w,
        narrativeHint: w.counterHint,
      }
    }
    if (attempt.skillCheckPassed && w.counterHint.match(/DC \d+/)) {
      return {
        matched: true,
        weakness: w,
        narrativeHint: w.counterHint,
      }
    }
  }
  return {
    matched: false,
    narrativeHint:
      "The strike lands anyway—choose wit to exploit a tell, heart for Duet Magic, or risk to press the assault.",
  }
}

export function recommendStance(phase: BossPhaseDef): PlayerStance | null {
  const first = phase.telegraph.recommendedStances?.[0]
  if (first) return first
  if (phase.weaknesses.some((w) => w.counterStances.includes("wit"))) return "wit"
  if (phase.weaknesses.some((w) => w.duetSpellId)) return "heart"
  return "risk"
}