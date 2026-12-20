import { getDefaultRoundActions } from "@/lib/game/combat"
import { feetToCombatCells } from "@/lib/game/explore/combat-grid"
import { seededInitiative } from "@/lib/game/explore/combat-rng"
import type { ExploreCombatFighter, ExploreCombatPhase } from "@/lib/game/explore/combat-types"

export function sortInitiativeOrder(fighters: ExploreCombatFighter[]): string[] {
  return [...fighters]
    .sort((a, b) => {
      if (b.initiative !== a.initiative) return b.initiative - a.initiative
      return a.id.localeCompare(b.id)
    })
    .map((f) => f.id)
}

export function rollFighterInitiatives(
  seed: string,
  fighters: ExploreCombatFighter[],
): ExploreCombatFighter[] {
  return fighters.map((f) => ({
    ...f,
    initiative: seededInitiative(seed, f.id, f.dexMod),
  }))
}

export function freshTurnEconomy(
  characterClass?: string,
): Pick<
  ExploreCombatPhase,
  "movementRemaining" | "actionRemaining" | "bonusActionRemaining" | "reactionAvailable"
> {
  const round = getDefaultRoundActions(characterClass)
  return {
    movementRemaining: feetToCombatCells(round.movement),
    actionRemaining: round.actions,
    bonusActionRemaining: round.bonusActions,
    reactionAvailable: round.reactions > 0,
  }
}

export function activeFighter(combat: ExploreCombatPhase): ExploreCombatFighter | null {
  const id = combat.order[combat.turnIndex]
  if (!id) return null
  return combat.fighters.find((f) => f.id === id) ?? null
}

export function playerFighter(combat: ExploreCombatPhase): ExploreCombatFighter | null {
  return combat.fighters.find((f) => f.team === "player") ?? null
}

export function advanceTurn(
  combat: ExploreCombatPhase,
  characterClass?: string,
): ExploreCombatPhase {
  if (combat.status !== "active") return combat
  const living = new Set(combat.fighters.filter((f) => f.hp > 0).map((f) => f.id))
  for (let offset = 1; offset <= combat.order.length; offset++) {
    const index = combat.turnIndex + offset
    const turnIndex = index % combat.order.length
    if (!living.has(combat.order[turnIndex])) continue
    return {
      ...combat,
      round: combat.round + Math.floor(index / combat.order.length),
      turnIndex,
      extraAttacksRemaining: 0,
      ...freshTurnEconomy(characterClass ?? combat.characterClass),
    }
  }
  return combat
}
