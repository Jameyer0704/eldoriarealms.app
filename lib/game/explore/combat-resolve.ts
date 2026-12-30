import { rollAttack } from "@/lib/game/combat"
import { bossPhaseDef, detectPhaseTransition, phaseFromHp, resolveCounter } from "@/lib/game/bosses"
import { recoverFromDefeat, scaleIncomingDamage, type DifficultyMode } from "@/lib/game/difficulty"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import { combatPath, inAttackRange, parseCellId } from "@/lib/game/explore/combat-grid"
import { formatAttackHitChanceLine, resolveAttackModifier } from "@/lib/game/explore/combat-hit"
import {
  activeFighter,
  advanceTurn,
  freshTurnEconomy,
  playerFighter,
} from "@/lib/game/explore/combat-initiative"
import { mulberry32, hashSeed, seededD20 } from "@/lib/game/explore/combat-rng"
import { violenceLineForBossPhase } from "@/lib/game/explore/combat-violence"
import {
  COMBAT_DASH_CHOICE,
  COMBAT_END_TURN_CHOICE,
  COMBAT_FLEE_CHOICE,
  type CombatActionResult,
  type CombatResolveContext,
  type EngineEffect,
  type ExploreCombatFighter,
  type ExploreCombatPhase,
} from "@/lib/game/explore/combat-types"

export const CANTRIP_RANGE = 6

function strike(
  combat: ExploreCombatPhase,
  actor: ExploreCombatFighter,
  ac: number,
  modifier: number,
  expression: string,
  label: string,
) {
  // Each attack has a slot in the turn. Request ids never affect the dice.
  const key = `${combat.round}:${actor.id}:${combat.extraAttacksRemaining}`
  const d20 = seededD20(combat.seed, key)
  const attack = rollAttack(d20, modifier, ac)
  let damage = 0
  if (attack.hit) {
    const match = /^(\d+)d(\d+)([+-]\d+)?$/.exec(expression)
    if (!match) throw new Error("Invalid attack dice.")
    const rng = mulberry32(hashSeed(`${combat.seed}:dmg:${key}`))
    const count = Number(match[1]) * (attack.critical ? 2 : 1)
    damage = Number(match[3] ?? 0)
    for (let i = 0; i < count; i++) damage += 1 + Math.floor(rng() * Number(match[2]))
    damage = Math.max(1, damage)
  }
  return {
    d20,
    modifier,
    total: attack.total,
    success: attack.hit,
    critical: attack.critical,
    damage,
    label: `${label} vs AC ${ac}`,
  }
}

function updateFighter(
  combat: ExploreCombatPhase,
  id: string,
  patch: Partial<ExploreCombatFighter>,
) {
  return {
    ...combat,
    fighters: combat.fighters.map((f) => (f.id === id ? { ...f, ...patch } : f)),
  }
}

function occupied(
  combat: ExploreCombatPhase,
  actor: ExploreCombatFighter,
  target?: ExploreCombatFighter,
) {
  return new Set(
    combat.fighters
      .filter((f) => f.hp > 0 && f !== actor && f !== target)
      .map((f) => `${f.cell.row},${f.cell.col}`),
  )
}

export function stanceBonus(
  combat: ExploreCombatPhase,
  target: ExploreCombatFighter,
  choiceId?: string,
) {
  const boss = combat.bossDef
  if (!boss || target.bossId !== boss.id) return 0
  const stance = choiceId?.replace(/^boss_stance_/, "")
  if (stance !== "risk" && stance !== "wit" && stance !== "heart") return 0
  const phase = bossPhaseDef(boss, phaseFromHp(target.hp, target.maxHp, boss.phaseMode))
  return phase && resolveCounter(phase, { stance }).matched ? 2 : 0
}

function refused(actionId: string, reason: string): CombatActionResult {
  return { actionId, applied: [], refused: { reason }, narrationHint: reason, combat: null }
}

export function resolveExploreCombatAction(
  ctx: CombatResolveContext,
  walkable: string[],
): CombatActionResult {
  const { action, combat } = ctx
  const actionId = action.id
  const actor = activeFighter(combat)
  if (combat.status !== "active") return refused(actionId, "Combat is over.")
  if (!actor || actor.hp <= 0 || actor.team !== "player" || action.source !== "combat") {
    return refused(actionId, "Wait for your turn.")
  }
  if (action.verb === "wait" && action.choiceId === COMBAT_FLEE_CHOICE) {
    return {
      actionId,
      applied: [{ type: "end_combat", victory: false }],
      narrationHint: "You withdraw without taking the spoils.",
      combat: { ...combat, status: "fled" },
    }
  }
  if (action.verb === "wait" && action.choiceId === COMBAT_END_TURN_CHOICE) {
    const next = advanceTurn(combat, ctx.characterClass)
    const banner = EXPLORE_COMBAT_COPY.theirTurn(activeFighter(next)?.name ?? "Foe")
    return { actionId, applied: [], narrationHint: banner, combat: next, ui: { banner } }
  }

  const target =
    action.target?.kind === "enemy"
      ? combat.fighters.find((f) => f.id === action.target?.id && f.team === "enemy" && f.hp > 0)
      : undefined
  if (action.verb === "move") {
    const dash = action.choiceId === COMBAT_DASH_CHOICE
    const bonusDash = dash && combat.bonusActionRemaining > 0
    if (dash && !bonusDash && !combat.actionRemaining)
      return refused(actionId, "You already acted.")
    const goal = action.target?.kind === "cell" ? parseCellId(action.target.id) : target?.cell
    if (!goal) return refused(actionId, "Select a destination.")
    const path = combatPath(walkable, actor.cell, goal, occupied(combat, actor, target))
    const budget = combat.movementRemaining + (dash ? freshTurnEconomy().movementRemaining : 0)
    // Approach an enemy as far as possible, but never enter their square.
    const steps = target ? Math.min(budget, path.length - 2) : path.length - 1
    if (steps < 1 || steps > budget) return refused(actionId, EXPLORE_COMBAT_COPY.tooFar)
    return {
      actionId,
      applied: [],
      narrationHint: `You ${dash ? "dash" : "move"} ${steps * 5} feet.`,
      combat: {
        ...updateFighter(combat, actor.id, { cell: path[steps] }),
        movementRemaining: budget - steps,
        actionRemaining: dash && !bonusDash ? 0 : combat.actionRemaining,
        bonusActionRemaining: bonusDash ? 0 : combat.bonusActionRemaining,
      },
    }
  }

  const casting = action.verb === "cast"
  if (!casting && action.verb !== "attack")
    return refused(actionId, "That action is not available in combat.")
  if (!target) return refused(actionId, "No valid target.")
  const ability = casting ? actor.cantrip : actor
  if (!ability) return refused(actionId, EXPLORE_COMBAT_COPY.noMagic)
  if (!combat.actionRemaining && (casting || !combat.extraAttacksRemaining)) {
    return refused(actionId, "You already acted.")
  }
  if (!inAttackRange(walkable, actor.cell, target.cell, casting ? CANTRIP_RANGE : 1)) {
    return refused(actionId, EXPLORE_COMBAT_COPY.tooFar)
  }

  const modifier = resolveAttackModifier({
    proficiencyAndAbility: ability.attackBonus + stanceBonus(combat, target, action.choiceId),
    gear: ctx.gearDiceBonus,
  })
  const roll = strike(
    combat,
    actor,
    target.ac,
    modifier,
    ability.damageExpr,
    casting ? "Cantrip" : "Attack",
  )
  const hp = Math.max(0, target.hp - roll.damage)
  const next = updateFighter(combat, target.id, { hp })
  next.extraAttacksRemaining = casting
    ? 0
    : (combat.actionRemaining ? (actor.attacksPerAction ?? 1) : combat.extraAttacksRemaining) - 1
  next.actionRemaining = 0
  const applied: EngineEffect[] = []
  const ui: CombatActionResult["ui"] = {
    hitChanceLine: formatAttackHitChanceLine(target.name, modifier, target.ac),
  }
  let narrationHint = roll.success
    ? `${roll.critical ? "Critical hit! " : ""}${target.name} takes ${roll.damage} damage.`
    : "Your attack misses."
  if (target.bossId && combat.bossDef && roll.success) {
    const boss = combat.bossDef
    const phase = phaseFromHp(hp, target.maxHp, boss.phaseMode)
    ui.violenceLine = violenceLineForBossPhase(boss, phase, ctx.contentMode)
    ui.phaseTransition =
      hp > 0 && !!detectPhaseTransition(target.hp, hp, target.maxHp, boss.phaseMode)
    if (ui.phaseTransition) narrationHint += ` Phase ${phase} begins.`
  }
  if (!next.fighters.some((f) => f.team === "enemy" && f.hp > 0)) {
    next.status = "victory"
    next.extraAttacksRemaining = 0
    ui.banner = EXPLORE_COMBAT_COPY.victory
    for (const key of combat.bossDef?.storyFlags ?? [])
      applied.push({ type: "flag", key, value: true })
    applied.push({ type: "end_combat", victory: true })
  }
  return { actionId, applied, narrationHint, roll, combat: next, ui }
}

export function resolveExploreCombatEnemyTurn(
  combat: ExploreCombatPhase,
  walkable: string[],
  difficultyMode: DifficultyMode = combat.difficultyMode,
): CombatActionResult {
  const actor = activeFighter(combat)
  const player = playerFighter(combat)
  const pass = { actionId: "enemy-pass", applied: [], narrationHint: "", combat }
  if (combat.status !== "active" || actor?.team !== "enemy" || !player || !player.hp) return pass
  if (!actor.hp) return { ...pass, combat: advanceTurn(combat) }

  const actionId = `enemy-${actor.id}`
  const path = combatPath(walkable, actor.cell, player.cell, occupied(combat, actor, player))
  const steps = Math.min(combat.movementRemaining, path.length - 2)
  const cell = steps > 0 ? path[steps] : actor.cell
  let next = updateFighter(combat, actor.id, { cell })
  if (!inAttackRange(walkable, cell, player.cell)) {
    const narrationHint = steps > 0 ? `${actor.name} closes in.` : `${actor.name} is blocked.`
    return { actionId, applied: [], narrationHint, combat: advanceTurn(next) }
  }

  const roll = strike(combat, actor, player.ac, actor.attackBonus, actor.damageExpr, actor.name)
  roll.damage = scaleIncomingDamage(difficultyMode, roll.damage)
  const hp = Math.max(0, player.hp - roll.damage)
  const narrationHint = roll.success
    ? `${actor.name} ${roll.critical ? "critically hits" : "hits"} for ${roll.damage} damage.`
    : `${actor.name} misses.`
  if (!hp) {
    const recovery = recoverFromDefeat({
      mode: difficultyMode,
      characterName: player.name,
      maxHitPoints: player.maxHp,
      rescuesUsed: combat.rescuesUsed,
    })
    next = updateFighter(next, player.id, { hp: recovery.hitPoints })
    return {
      actionId,
      applied: [{ type: "end_combat", victory: false }],
      roll,
      narrationHint: `${narrationHint} ${recovery.message}`,
      combat: {
        ...next,
        status: "defeat",
        rescuesUsed: recovery.rescuesUsed,
        playerSecondWindUsed: next.playerSecondWindUsed || recovery.kind === "second-wind",
      },
      ui: { banner: EXPLORE_COMBAT_COPY.defeat },
    }
  }
  next = updateFighter(next, player.id, { hp })
  return { actionId, applied: [], narrationHint, roll, combat: advanceTurn(next) }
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
