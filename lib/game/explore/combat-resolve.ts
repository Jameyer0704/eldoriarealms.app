import { rollAttack } from "@/lib/game/combat"
import { detectPhaseTransition, phaseFromHp } from "@/lib/game/bosses"
import { recoverFromDefeat, type DifficultyMode } from "@/lib/game/difficulty"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import { parseCellId, isWithinMovement, chebyshevDistance } from "@/lib/game/explore/combat-grid"
import {
  formatAttackHitChanceLine,
  resolveAttackModifier,
} from "@/lib/game/explore/combat-hit"
import {
  activeFighter,
  advanceTurn,
  playerFighter,
} from "@/lib/game/explore/combat-initiative"
import { mulberry32, hashSeed, seededD20 } from "@/lib/game/explore/combat-rng"
import { violenceLineForBossPhase } from "@/lib/game/explore/combat-violence"
import {
  COMBAT_DASH_CHOICE,
  COMBAT_END_TURN_CHOICE,
  type CombatActionResult,
  type CombatResolveContext,
  type EngineEffect,
  type ExploreCombatPhase,
} from "@/lib/game/explore/combat-types"
import { isWalkableCell } from "@/lib/game/explore/walk-grid"

const PLAYER_ID = "player"

function rollDamageExpr(expr: string, seed: string, key: string): number {
  const m = /^(\d+)d(\d+)(?:([+-])(\d+))?$/.exec(expr.trim())
  if (!m) return 1
  const count = Number.parseInt(m[1]!, 10)
  const sides = Number.parseInt(m[2]!, 10)
  const rng = mulberry32(hashSeed(`${seed}:dmg:${key}`))
  let total = 0
  for (let i = 0; i < count; i++) {
    total += 1 + Math.floor(rng() * sides)
  }
  if (m[3] && m[4]) {
    const mod = Number.parseInt(m[4], 10)
    total += m[3] === "-" ? -mod : mod
  }
  return Math.max(1, total)
}

function updateFighter(
  combat: ExploreCombatPhase,
  fighterId: string,
  patch: Partial<ExploreCombatPhase["fighters"][number]>,
): ExploreCombatPhase {
  return {
    ...combat,
    fighters: combat.fighters.map((f) => (f.id === fighterId ? { ...f, ...patch } : f)),
  }
}

function livingEnemies(combat: ExploreCombatPhase) {
  return combat.fighters.filter((f) => f.team === "enemy" && f.hp > 0)
}

function refused(actionId: string, reason: string): CombatActionResult {
  return { actionId, applied: [], refused: { reason }, narrationHint: reason, combat: null }
}

export function resolveExploreCombatAction(
  ctx: CombatResolveContext,
  walkable: string[],
): CombatActionResult {
  const { action, combat: initial } = ctx
  if (initial.status !== "active") {
    return refused(action.id, "Combat is over.")
  }

  let combat = { ...initial }
  const actor = activeFighter(combat)
  if (!actor) return refused(action.id, "No active combatant.")

  const isPlayerTurn = actor.id === PLAYER_ID
  if (!isPlayerTurn && action.source === "combat") {
    return refused(action.id, "Wait for your turn.")
  }

  if (action.verb === "move" && action.target?.kind === "cell") {
    if (!isPlayerTurn) return refused(action.id, EXPLORE_COMBAT_COPY.tooFar)
    const dest = parseCellId(action.target.id)
    if (!dest) return refused(action.id, "That square is not on the field.")
    if (!isWalkableCell(walkable, dest.row, dest.col)) {
      return refused(action.id, "You cannot stand there.")
    }
    const blocked = new Set(
      combat.fighters
        .filter((f) => f.hp > 0 && f.id !== PLAYER_ID)
        .map((f) => `${f.cell.row},${f.cell.col}`),
    )
    const dash = action.choiceId === COMBAT_DASH_CHOICE
    const budget = dash ? combat.movementRemaining * 2 : combat.movementRemaining
    if (!isWithinMovement(walkable, actor.cell, dest, budget, blocked)) {
      return refused(action.id, EXPLORE_COMBAT_COPY.tooFar)
    }
    const used = chebyshevDistance(actor.cell, dest)
    combat = updateFighter(combat, PLAYER_ID, { cell: dest })
    combat = {
      ...combat,
      movementRemaining: Math.max(0, combat.movementRemaining - used),
      ...(dash ? { actionRemaining: Math.max(0, combat.actionRemaining - 1) } : {}),
    }
    return {
      actionId: action.id,
      applied: [],
      narrationHint: dash ? "You surge forward." : "You shift position.",
      combat,
    }
  }

  if (action.choiceId === COMBAT_END_TURN_CHOICE || (action.verb === "wait" && action.choiceId === COMBAT_END_TURN_CHOICE)) {
    if (!isPlayerTurn) return refused(action.id, "Not your turn.")
    combat = advanceTurn(combat, ctx.characterClass)
    const next = activeFighter(combat)
    const banner =
      next?.team === "player"
        ? EXPLORE_COMBAT_COPY.yourTurn
        : EXPLORE_COMBAT_COPY.theirTurn(next?.name ?? "Foe")
    return {
      actionId: action.id,
      applied: [],
      narrationHint: banner,
      combat,
      ui: { banner },
    }
  }

  if (action.verb === "attack" && action.target?.kind === "enemy") {
    if (!isPlayerTurn) return refused(action.id, "Not your turn.")
    if (combat.actionRemaining < 1) return refused(action.id, "You already acted.")
    const target = combat.fighters.find((f) => f.id === action.target!.id && f.team === "enemy")
    if (!target || target.hp <= 0) return refused(action.id, "No valid target.")
    if (chebyshevDistance(actor.cell, target.cell) > 1) {
      return refused(action.id, EXPLORE_COMBAT_COPY.tooFar)
    }

    const mod = resolveAttackModifier({
      proficiencyAndAbility: actor.attackBonus,
      gear: ctx.gearDiceBonus ?? 0,
    })
    const d20 = seededD20(combat.seed, `${action.id}:atk:${combat.round}:${combat.turnIndex}`)
    const atk = rollAttack(d20, mod, target.ac)
    const applied: EngineEffect[] = []
    let narrationHint = atk.hit ? `${target.name} takes a hit.` : "Your strike misses."
    let violenceLine: string | undefined

    if (atk.hit) {
      const dmg = rollDamageExpr(actor.damageExpr, combat.seed, `${action.id}:dmg`)
      const hpBefore = target.hp
      const hpAfter = Math.max(0, hpBefore - dmg)
      combat = updateFighter(combat, target.id, { hp: hpAfter })

      if (target.bossId && combat.bossDef) {
        const phase = phaseFromHp(hpAfter, target.maxHp, combat.bossDef.phaseMode)
        violenceLine = violenceLineForBossPhase(combat.bossDef, phase, ctx.contentMode)
        const transition = detectPhaseTransition(hpBefore, hpAfter, target.maxHp, combat.bossDef.phaseMode)
        if (transition) {
          narrationHint = `${target.name} falters as the fight turns.`
        }
        if (hpAfter <= 0 && combat.bossDef.storyFlags[0]) {
          applied.push({ type: "flag", key: combat.bossDef.storyFlags[0]!, value: true })
        }
      }

      if (hpAfter <= 0 && livingEnemies(combat).length === 0) {
        combat = { ...combat, status: "victory", actionRemaining: 0 }
        applied.push({ type: "end_combat", victory: true })
        return {
          actionId: action.id,
          applied,
          narrationHint: EXPLORE_COMBAT_COPY.victory,
          combat,
          roll: {
            d20,
            modifier: mod,
            total: atk.total,
            success: true,
            label: `Attack vs AC ${target.ac}`,
          },
          ui: {
            violenceLine,
            hitChanceLine: formatAttackHitChanceLine(target.name, mod, target.ac),
            banner: EXPLORE_COMBAT_COPY.victory,
          },
        }
      }
    }

    combat = { ...combat, actionRemaining: 0 }
    return {
      actionId: action.id,
      applied,
      narrationHint,
      combat,
      roll: {
        d20,
        modifier: mod,
        total: atk.total,
        success: atk.hit,
        label: `Attack vs AC ${target.ac}`,
      },
      ui: {
        violenceLine,
        hitChanceLine: formatAttackHitChanceLine(target.name, mod, target.ac),
      },
    }
  }

  if (action.verb === "talk") {
    if (!isPlayerTurn) return refused(action.id, "Not your turn.")
    const target = combat.fighters.find((f) => f.team === "enemy" && f.hp > 0)
    if (target?.canTalk) {
      return {
        actionId: action.id,
        applied: [],
        narrationHint: EXPLORE_COMBAT_COPY.talkDown,
        combat,
      }
    }
    return refused(action.id, "They will not listen.")
  }

  if (action.verb === "cast") {
    return refused(action.id, EXPLORE_COMBAT_COPY.noMagic)
  }

  return refused(action.id, "That action is not available in combat.")
}

/** Apply mock enemy turn when AI slot is active (engine-owned). */
export function resolveExploreCombatEnemyTurn(
  combat: ExploreCombatPhase,
  walkable: string[],
  difficultyMode: DifficultyMode = "standard",
): CombatActionResult {
  const actor = activeFighter(combat)
  if (!actor || actor.team !== "enemy") {
    return { actionId: "enemy-pass", applied: [], narrationHint: "", combat }
  }

  const player = playerFighter(combat)
  if (!player || player.hp <= 0) {
    return { actionId: "enemy-pass", applied: [], narrationHint: "", combat }
  }

  const d20 = seededD20(combat.seed, `enemy:${actor.id}:${combat.round}:${combat.turnIndex}`)
  const atk = rollAttack(d20, actor.attackBonus, player.ac)
  let next = { ...combat }
  let narrationHint = `${actor.name} misses.`

  if (atk.hit) {
    const dmg = rollDamageExpr(actor.damageExpr, combat.seed, `enemy:${actor.id}`)
    const hpAfter = Math.max(0, player.hp - dmg)
    next = updateFighter(next, PLAYER_ID, { hp: hpAfter })
    narrationHint = `${actor.name} lands a blow.`

    if (hpAfter <= 0) {
      const mode: DifficultyMode = difficultyMode
      const recovery = recoverFromDefeat({
        mode,
        characterName: "You",
        maxHitPoints: player.maxHp,
        rescuesUsed: next.playerSecondWindUsed ? 1 : 0,
      })
      next = updateFighter(next, PLAYER_ID, { hp: recovery.hitPoints })
      next = {
        ...next,
        playerSecondWindUsed: recovery.rescuesUsed > 0,
        status: "fled",
      }
      return {
        actionId: `enemy-${actor.id}`,
        applied: [{ type: "end_combat", victory: false }],
        narrationHint: `${EXPLORE_COMBAT_COPY.defeat} ${recovery.message}`,
        combat: next,
        ui: { banner: EXPLORE_COMBAT_COPY.defeat },
      }
    }
  }

  next = advanceTurn(next)
  const banner =
    activeFighter(next)?.team === "player"
      ? EXPLORE_COMBAT_COPY.yourTurn
      : EXPLORE_COMBAT_COPY.theirTurn(activeFighter(next)?.name ?? "Foe")

  return {
    actionId: `enemy-${actor.id}`,
    applied: [],
    narrationHint,
    combat: next,
    ui: { banner },
  }
}

export function previewHitChanceForTarget(
  combat: ExploreCombatPhase,
  targetId: string,
  gearDiceBonus = 0,
): string | null {
  const actor = playerFighter(combat)
  const target = combat.fighters.find((f) => f.id === targetId)
  if (!actor || !target) return null
  const mod = resolveAttackModifier({
    proficiencyAndAbility: actor.attackBonus,
    gear: gearDiceBonus,
  })
  return formatAttackHitChanceLine(target.name, mod, target.ac)
}