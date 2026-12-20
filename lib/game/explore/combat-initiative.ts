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

export function freshTurnEconomy(characterClass?: string): Pick<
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

export function advanceTurn(combat: ExploreCombatPhase, characterClass?: string): ExploreCombatPhase {
  const nextIndex = combat.turnIndex + 1
  if (nextIndex >= combat.order.length) {
    const economy = freshTurnEconomy(characterClass)
    return {
      ...combat,
      round: combat.round + 1,
      turnIndex: 0,
      ...economy,
    }
  }
  const economy = freshTurnEconomy(characterClass)
  return {
    ...combat,
    turnIndex: nextIndex,
    ...economy,
  }
}