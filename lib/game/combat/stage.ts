import type { SceneStageCombat } from "@/components/stage/types"
import type { CombatEncounter } from "@/lib/game/combat/types"

/** Feed SceneStage's enemy portrait + HP bar. Does not edit the stage. */
export function sceneStageCombatFromEncounter(
  encounter: CombatEncounter | null | undefined,
): SceneStageCombat | null {
  if (!encounter) return null
  const enemy =
    encounter.fighters.find((fighter) => fighter.team === "enemy" && fighter.hp > 0) ??
    encounter.fighters.find((fighter) => fighter.team === "enemy")
  if (!enemy) return null
  return {
    name: enemy.name,
    enemyId: enemy.enemyId,
    portraitSrc: enemy.portraitSrc,
    hp: enemy.hp,
    maxHp: enemy.maxHp,
  }
}
