import type { CombatFighter, EnemyIntent } from "@/lib/game/combat/types"

const INTENTS: EnemyIntent[] = [
  { kind: "attack", label: "Winding up a slash" },
  { kind: "heavy", label: "Gathering for a heavy blow" },
  { kind: "guard", label: "Watching for an opening" },
]

export function enemyIntentFor(fighter: CombatFighter, round: number): EnemyIntent {
  if (fighter.hp * 3 <= fighter.maxHp) {
    return { kind: "heavy", label: "Desperate and swinging hard" }
  }
  return INTENTS[(round + fighter.initiative) % INTENTS.length]!
}

export function withEnemyIntents(fighters: CombatFighter[], round: number): CombatFighter[] {
  return fighters.map((fighter) =>
    fighter.team === "enemy" && fighter.hp > 0
      ? { ...fighter, intent: enemyIntentFor(fighter, round) }
      : { ...fighter, intent: undefined },
  )
}
