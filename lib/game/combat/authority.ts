import { armorClassFromGear } from "@/lib/game/combat/armor"
import { resolveCombatAction, resolveUntilPlayerTurn, startRegisteredCombat } from "@/lib/game/combat/engine"
import {
  persistCombatEncounter,
  readRegisteredCombat,
  registerCombatEncounter,
} from "@/lib/game/combat/persist"
import { cryptoRng } from "@/lib/game/combat/rng"
import { sceneStageCombatFromEncounter } from "@/lib/game/combat/stage"
import type {
  CombatActionRequest,
  CombatEnemyTemplate,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatRng,
  CombatSpellOption,
  CombatTurnResult,
} from "@/lib/game/combat/types"

export type AuthoritativeCombatCommand =
  | {
      type: "start"
      enemy: CombatEnemyTemplate
      ownerPlayerId: string
      seed: string
    }
  | { type: "act"; action: CombatActionRequest }
  | { type: "sync-gear" }

export type AuthoritativeCombatInput = {
  memory: Record<string, unknown>
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  command: AuthoritativeCombatCommand
  rng?: CombatRng
}

export type AuthoritativeCombatResult = CombatTurnResult & {
  memory: Record<string, unknown>
}

/**
 * Server-side combat resolver. Call this from existing combat actions or from
 * WS-1's turn-combat interface. Client snapshots never start or settle a fight.
 */
export function applyAuthoritativeCombat(input: AuthoritativeCombatInput): AuthoritativeCombatResult {
  const rng = input.rng ?? cryptoRng()
  if (input.command.type === "start") {
    if (readRegisteredCombat(input.memory)) {
      const current = readRegisteredCombat(input.memory)!
      return {
        encounter: current,
        player: input.player,
        inventory: input.inventory,
        refused: "COMBAT_ACTIVE",
        stageCombat: sceneStageCombatFromEncounter(current),
        memory: input.memory,
      }
    }
    const started = startRegisteredCombat({
      player: input.player,
      inventory: input.inventory,
      spells: input.spells,
      enemy: input.command.enemy,
      ownerPlayerId: input.command.ownerPlayerId,
      seed: input.command.seed,
      rng,
    })
    return {
      ...started,
      memory: registerCombatEncounter(input.memory, started.encounter),
    }
  }

  const saved = readRegisteredCombat(input.memory)
  if (!saved) {
    return {
      encounter: emptyEncounter(input.player),
      player: input.player,
      inventory: input.inventory,
      refused: "ENCOUNTER_NOT_REGISTERED",
      stageCombat: null,
      memory: input.memory,
    }
  }

  if (input.command.type === "sync-gear") {
    const ac = armorClassFromGear(input.player, input.inventory)
    const encounter = {
      ...saved,
      fighters: saved.fighters.map((fighter) =>
        fighter.team === "player" ? { ...fighter, ac } : fighter,
      ),
    }
    return {
      encounter,
      player: { ...input.player, storedAc: ac },
      inventory: input.inventory,
      stageCombat: sceneStageCombatFromEncounter(encounter),
      memory: persistCombatEncounter(input.memory, encounter),
    }
  }

  const resolved = resolveCombatAction({
    encounter: saved,
    player: input.player,
    inventory: input.inventory,
    spells: input.spells,
    action: input.command.action,
    rng,
  })
  const settled =
    resolved.refused || resolved.encounter.status !== "active"
      ? resolved
      : resolveUntilPlayerTurn(resolved.encounter, resolved.player, resolved.inventory, rng)
  return {
    ...settled,
    memory: persistCombatEncounter(input.memory, settled.encounter),
  }
}

function emptyEncounter(player: CombatPlayerSnapshot) {
  return {
    id: "none",
    registered: true as const,
    ownerPlayerId: player.id,
    revision: 0,
    seed: "",
    status: "fled" as const,
    round: 0,
    turnIndex: 0,
    order: [player.id, "none"],
    fighters: [],
    playerDefending: false,
    lastRoll: null,
    lastFeedback: null,
    loot: [],
    gold: 0,
    xp: 0,
  }
}
