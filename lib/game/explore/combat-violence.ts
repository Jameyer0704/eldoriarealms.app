import { bossPhaseDef, type BossDef } from "@/lib/game/bosses"
import type { ContentMode } from "@/lib/game/engine-types"

const PG13_STRIKE = "Steel rings. The blow lands with a hard, stylized crack—no gore, only consequence."
const PG13_FINISHER = "The foe folds. The scene stays cartoon-bright; the danger is past."

export function violenceLineForBossPhase(
  boss: BossDef,
  phase: 1 | 2 | 3,
  contentMode: ContentMode,
): string {
  const def = bossPhaseDef(boss, phase)
  if (contentMode === "mature" && def?.matureViolenceNote) {
    return def.matureViolenceNote
  }
  if (phase >= 2) return PG13_FINISHER
  return PG13_STRIKE
}

export function violenceAllowedGraphic(contentMode: ContentMode): boolean {
  return contentMode === "mature"
}