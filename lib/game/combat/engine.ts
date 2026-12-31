import { rollAttack } from "@/lib/game/combat"
import { abilityModifier } from "@/lib/game/progression"
import { armorClassFromGear, syncPlayerArmorClass } from "@/lib/game/combat/armor"
import { withEnemyIntents } from "@/lib/game/combat/intent"
import { applyLootToInventory, victoryLoot } from "@/lib/game/combat/loot"
import { rollDiceExpr } from "@/lib/game/combat/rng"
import { spendSpellSlot } from "@/lib/game/combat/slots"
import { sceneStageCombatFromEncounter } from "@/lib/game/combat/stage"
import { playerAttackProfile, spellcastingModifier } from "@/lib/game/combat/weapons"
import type {
  CombatEncounter,
  CombatFeedback,
  CombatFighter,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatResolveInput,
  CombatRollBreakdown,
  CombatRng,
  CombatSpellOption,
  CombatStartInput,
  CombatTurnResult,
} from "@/lib/game/combat/types"

function cloneEncounter(encounter: CombatEncounter): CombatEncounter {
  return {
    ...encounter,
    order: [...encounter.order],
    fighters: encounter.fighters.map((fighter) => ({ ...fighter, intent: fighter.intent ? { ...fighter.intent } : undefined })),
    loot: encounter.loot.map((item) => ({ ...item })),
    lastRoll: encounter.lastRoll
      ? { ...encounter.lastRoll, modifiers: encounter.lastRoll.modifiers.map((mod) => ({ ...mod })) }
      : null,
    lastFeedback: encounter.lastFeedback ? { ...encounter.lastFeedback } : null,
  }
}

function playerOf(encounter: CombatEncounter): CombatFighter {
  return encounter.fighters.find((fighter) => fighter.team === "player")!
}

function livingEnemy(encounter: CombatEncounter, targetId?: string): CombatFighter | undefined {
  return encounter.fighters.find(
    (fighter) =>
      fighter.team === "enemy" &&
      fighter.hp > 0 &&
      (!targetId || fighter.id === targetId),
  )
}

function activeFighter(encounter: CombatEncounter): CombatFighter | undefined {
  const id = encounter.order[encounter.turnIndex]
  return encounter.fighters.find((fighter) => fighter.id === id)
}

function patchFighter(encounter: CombatEncounter, id: string, patch: Partial<CombatFighter>): CombatEncounter {
  return {
    ...encounter,
    fighters: encounter.fighters.map((fighter) => (fighter.id === id ? { ...fighter, ...patch } : fighter)),
  }
}

function resultOf(
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
  refused?: string,
): CombatTurnResult {
  return {
    encounter,
    player,
    inventory,
    refused,
    stageCombat: sceneStageCombatFromEncounter(encounter),
  }
}

function attackBreakdown(
  natural: number,
  modifiers: Array<{ label: string; value: number }>,
  targetAc: number,
): CombatRollBreakdown {
  const modifier = modifiers.reduce((sum, entry) => sum + entry.value, 0)
  const attack = rollAttack(natural, modifier, targetAc)
  return {
    die: "d20",
    natural,
    modifiers,
    total: attack.total,
    targetAc,
    hit: attack.hit,
    critical: attack.critical,
    fumble: attack.isMiss,
  }
}

function finishIfNeeded(
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
): { encounter: CombatEncounter; player: CombatPlayerSnapshot; inventory: CombatGearItem[] } {
  const enemyAlive = encounter.fighters.some((fighter) => fighter.team === "enemy" && fighter.hp > 0)
  const hero = playerOf(encounter)
  if (!enemyAlive) {
    const reward = victoryLoot()
    const nextPlayer = {
      ...player,
      hp: hero.hp,
      gold: player.gold + reward.gold,
      xp: player.xp + reward.xp,
    }
    return {
      encounter: {
        ...encounter,
        status: "victory",
        loot: reward.loot,
        gold: reward.gold,
        xp: reward.xp,
        lastFeedback: encounter.lastFeedback ?? {
          kind: "info",
          targetName: hero.name,
          text: `Victory. ${reward.gold} gp and ${reward.loot.map((item) => item.name).join(", ")} go into your pack.`,
        },
        fighters: withEnemyIntents(encounter.fighters, encounter.round),
      },
      player: nextPlayer,
      inventory: applyLootToInventory(inventory, reward.loot),
    }
  }
  if (hero.hp <= 0) {
    const recovered = Math.max(1, Math.floor(hero.maxHp / 2))
    return {
      encounter: {
        ...encounter,
        status: "defeat",
        fighters: encounter.fighters.map((fighter) =>
          fighter.team === "player" ? { ...fighter, hp: recovered } : fighter,
        ),
        lastFeedback: {
          kind: "info",
          targetName: hero.name,
          text: "You fall, then wake with the fight lost.",
        },
      },
      player: { ...player, hp: recovered },
      inventory,
    }
  }
  return { encounter, player: { ...player, hp: hero.hp }, inventory }
}

function advanceTurn(encounter: CombatEncounter): CombatEncounter {
  let turnIndex = encounter.turnIndex
  let round = encounter.round
  for (let i = 0; i < encounter.order.length; i++) {
    turnIndex += 1
    if (turnIndex >= encounter.order.length) {
      turnIndex = 0
      round += 1
    }
    const next = encounter.fighters.find((fighter) => fighter.id === encounter.order[turnIndex])
    if (next && next.hp > 0) {
      return {
        ...encounter,
        turnIndex,
        round,
        playerDefending: next.team === "player" ? false : encounter.playerDefending,
        fighters: withEnemyIntents(encounter.fighters, round),
      }
    }
  }
  return encounter
}

function resolveEnemyTurns(
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
  rng: CombatRng,
): { encounter: CombatEncounter; player: CombatPlayerSnapshot; inventory: CombatGearItem[] } {
  let next = encounter
  let heroState = player
  let bag = inventory
  for (let i = 0; i < next.order.length && next.status === "active"; i++) {
    const actor = activeFighter(next)
    if (!actor || actor.team !== "enemy") break
    if (actor.hp <= 0) {
      next = advanceTurn(next)
      continue
    }
    const hero = playerOf(next)
    const ac = hero.ac + (next.playerDefending ? 2 : 0)
    const natural = rng.d20()
    const roll = attackBreakdown(natural, [{ label: actor.name, value: actor.attackBonus }], ac)
    let feedback: CombatFeedback
    if (!roll.hit) {
      feedback = {
        kind: "miss",
        targetName: hero.name,
        text: `${actor.name} misses.`,
      }
    } else {
      const damage = rollDiceExpr(actor.damageExpr, rng, roll.critical).total
      const hp = Math.max(0, hero.hp - damage)
      next = patchFighter(next, hero.id, { hp })
      feedback = {
        kind: "damage",
        amount: damage,
        targetName: hero.name,
        text: `${actor.name} hits for ${damage} damage.`,
      }
    }
    next = {
      ...next,
      lastRoll: next.lastRoll ?? roll,
      lastFeedback: {
        ...feedback,
        text: next.lastFeedback?.text ? `${next.lastFeedback.text} ${feedback.text}` : feedback.text,
      },
    }
    const finished = finishIfNeeded(next, heroState, bag)
    next = finished.encounter
    heroState = finished.player
    bag = finished.inventory
    if (next.status !== "active") break
    next = advanceTurn(next)
  }
  return { encounter: next, player: heroState, inventory: bag }
}

function consumeItem(inventory: CombatGearItem[], itemId: string): CombatGearItem[] {
  return inventory
    .map((item) => {
      if (item.id !== itemId) return item
      const quantity = (item.quantity ?? 1) - 1
      return { ...item, quantity }
    })
    .filter((item) => (item.quantity ?? 1) > 0)
}

export function startRegisteredCombat(input: CombatStartInput): CombatTurnResult {
  const synced = syncPlayerArmorClass(input.player, input.inventory)
  const dexMod = abilityModifier(synced.dexterity)
  const profile = playerAttackProfile(synced, input.inventory)
  const playerInit = input.rng.d20() + dexMod
  const enemyInit = input.rng.d20() + input.enemy.dexMod
  const playerFighter: CombatFighter = {
    id: synced.id,
    name: synced.name,
    team: "player",
    hp: synced.hp,
    maxHp: synced.maxHp,
    ac: synced.storedAc,
    initiative: playerInit,
    dexMod,
    attackBonus: profile.attackBonus,
    damageExpr: profile.damageExpr,
  }
  const enemyFighter: CombatFighter = {
    id: input.enemy.id,
    name: input.enemy.name,
    team: "enemy",
    enemyId: input.enemy.enemyId ?? input.enemy.id,
    portraitSrc: input.enemy.portraitSrc,
    hp: input.enemy.maxHp,
    maxHp: input.enemy.maxHp,
    ac: input.enemy.ac,
    initiative: enemyInit,
    dexMod: input.enemy.dexMod,
    attackBonus: input.enemy.attackBonus,
    damageExpr: input.enemy.damageExpr,
  }
  const fighters = [playerFighter, enemyFighter]
  const order = [...fighters]
    .sort((a, b) => b.initiative - a.initiative || (a.team === "player" ? -1 : 1))
    .map((fighter) => fighter.id)
  let encounter: CombatEncounter = {
    id: `enc-${input.seed}`,
    registered: true,
    ownerPlayerId: input.ownerPlayerId,
    revision: 1,
    seed: input.seed,
    status: "active",
    round: 1,
    turnIndex: 0,
    order,
    fighters: withEnemyIntents(fighters, 1),
    playerDefending: false,
    lastRoll: null,
    lastFeedback: {
      kind: "info",
      targetName: input.enemy.name,
      text: `${synced.name} ${playerInit} vs ${input.enemy.name} ${enemyInit}.`,
    },
    loot: [],
    gold: 0,
    xp: 0,
  }
  if (activeFighter(encounter)?.team === "enemy") {
    return resolveUntilPlayerTurn(encounter, synced, input.inventory, input.rng)
  }
  return resultOf(encounter, synced, input.inventory)
}

export function resolveCombatAction(input: CombatResolveInput): CombatTurnResult {
  const encounter = cloneEncounter(input.encounter)
  let player = syncPlayerArmorClass(input.player, input.inventory)
  let inventory = input.inventory.map((item) => ({ ...item }))
  const liveAc = armorClassFromGear(player, inventory)
  let next = patchFighter(encounter, player.id, {
    ac: liveAc,
    hp: player.hp,
  })
  player = { ...player, storedAc: liveAc }

  if (next.status !== "active") {
    return resultOf(next, player, inventory, "Combat is over.")
  }
  const actor = activeFighter(next)
  if (!actor || actor.team !== "player") {
    return resultOf(next, player, inventory, "Wait for your turn.")
  }

  const refuse = (reason: string) => resultOf(next, player, inventory, reason)

  const action = input.action
  switch (action.kind) {
    case "attack": {
      const target = livingEnemy(next, action.targetId)
      if (!target) return refuse("No valid target.")
      const profile = playerAttackProfile(player, inventory)
      const natural = input.rng.d20()
      const roll = attackBreakdown(
        natural,
        [
          { label: "Ability", value: profile.abilityMod },
          { label: "Proficiency", value: profile.proficiency },
        ],
        target.ac,
      )
      if (!roll.hit) {
        next = {
          ...next,
          lastRoll: roll,
          lastFeedback: { kind: "miss", targetName: target.name, text: "Your attack misses." },
        }
      } else {
        const damage = rollDiceExpr(profile.damageExpr, input.rng, roll.critical).total
        next = patchFighter(next, target.id, { hp: Math.max(0, target.hp - damage) })
        next = {
          ...next,
          lastRoll: roll,
          lastFeedback: {
            kind: "damage",
            amount: damage,
            targetName: target.name,
            text: `${target.name} takes ${damage} damage.`,
          },
        }
      }
      break
    }
    case "spell": {
      const spell = input.spells.find((entry) => entry.id === action.spellId)
      if (!spell) return refuse("You do not know that spell.")
      const spent = spendSpellSlot(player.spellSlots, spell.level)
      if (!spent.ok) return refuse(spent.reason)
      player = { ...player, spellSlots: spent.slots }
      next = applySpell(next, player, spell, action.targetId, input.rng)
      if (next.lastFeedback?.kind === "info" && next.lastFeedback.text.startsWith("REFUSE:")) {
        return refuse(next.lastFeedback.text.slice(7))
      }
      break
    }
    case "defend": {
      next = {
        ...next,
        playerDefending: true,
        lastRoll: null,
        lastFeedback: {
          kind: "defend",
          targetName: player.name,
          text: "You raise your guard. Attacks against you are harder to land.",
        },
      }
      break
    }
    case "item": {
      const item = inventory.find((entry) => entry.id === action.itemId)
      if (!item || (item.quantity ?? 1) < 1) return refuse("You do not have that item.")
      if (!item.healExpr) return refuse("That item cannot be used in combat.")
      const healedRoll = rollDiceExpr(item.healExpr, input.rng).total
      const hero = playerOf(next)
      const healed = Math.min(hero.maxHp - hero.hp, healedRoll)
      next = patchFighter(next, hero.id, { hp: hero.hp + healed })
      player = { ...player, hp: hero.hp + healed }
      inventory = consumeItem(inventory, item.id)
      next = {
        ...next,
        lastRoll: null,
        lastFeedback: {
          kind: "heal",
          amount: healed,
          targetName: player.name,
          text: `${item.name} restores ${healed} HP.`,
        },
      }
      break
    }
    case "flee": {
      const natural = input.rng.d20()
      const dex = abilityModifier(player.dexterity)
      const roll = attackBreakdown(natural, [{ label: "DEX", value: dex }], 12)
      if (roll.total >= 12 && !roll.fumble) {
        next = {
          ...next,
          status: "fled",
          lastRoll: roll,
          lastFeedback: { kind: "flee", targetName: player.name, text: "You slip away from the fight." },
        }
        return resultOf({ ...next, revision: next.revision + 1 }, player, inventory)
      }
      next = {
        ...next,
        lastRoll: roll,
        lastFeedback: { kind: "info", targetName: player.name, text: "You fail to break away." },
      }
      break
    }
    default:
      return refuse("Unknown action.")
  }

  const finished = finishIfNeeded(next, player, inventory)
  next = finished.encounter
  player = finished.player
  inventory = finished.inventory
  if (next.status === "active") {
    next = advanceTurn(next)
  }
  next = { ...next, revision: next.revision + 1, fighters: withEnemyIntents(next.fighters, next.round) }
  return resultOf(next, player, inventory)
}

/** Run enemy turns until the player can act again, combat ends, or the order stalls. */
export function resolveUntilPlayerTurn(
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
  rng: CombatRng,
): CombatTurnResult {
  if (encounter.status !== "active") {
    return resultOf(encounter, player, inventory)
  }
  const after = resolveEnemyTurns(encounter, player, inventory, rng)
  return resultOf(after.encounter, after.player, after.inventory)
}

function applySpell(
  encounter: CombatEncounter,
  player: CombatPlayerSnapshot,
  spell: CombatSpellOption,
  targetId: string | undefined,
  rng: CombatRng,
): CombatEncounter {
  if (spell.healing) {
    const hero = playerOf(encounter)
    const amount = rollDiceExpr(spell.healing, rng).total + Math.max(0, spellcastingModifier(player))
    const healed = Math.min(hero.maxHp - hero.hp, amount)
    const next = patchFighter(encounter, hero.id, { hp: hero.hp + healed })
    return {
      ...next,
      lastRoll: null,
      lastFeedback: {
        kind: "heal",
        amount: healed,
        targetName: hero.name,
        text: `${spell.name} restores ${healed} HP.`,
      },
    }
  }
  const target = livingEnemy(encounter, targetId)
  if (!target) {
    return {
      ...encounter,
      lastFeedback: { kind: "info", targetName: player.name, text: "REFUSE:No valid target." },
    }
  }
  if (spell.attack) {
    const natural = rng.d20()
    const ability = spellcastingModifier(player)
    const proficiency = playerAttackProfile(player, []).proficiency
    const roll = attackBreakdown(
      natural,
      [
        { label: "Spellcasting", value: ability },
        { label: "Proficiency", value: proficiency },
      ],
      target.ac,
    )
    if (!roll.hit) {
      return {
        ...encounter,
        lastRoll: roll,
        lastFeedback: { kind: "miss", targetName: target.name, text: `${spell.name} misses.` },
      }
    }
    const damage = rollDiceExpr(spell.damage ?? "1d10", rng, roll.critical).total
    const next = patchFighter(encounter, target.id, { hp: Math.max(0, target.hp - damage) })
    return {
      ...next,
      lastRoll: roll,
      lastFeedback: {
        kind: "damage",
        amount: damage,
        targetName: target.name,
        text: `${spell.name} hits for ${damage} damage.`,
      },
    }
  }
  const damage = rollDiceExpr(spell.damage ?? "1d4+1", rng).total
  const next = patchFighter(encounter, target.id, { hp: Math.max(0, target.hp - damage) })
  return {
    ...next,
    lastRoll: null,
    lastFeedback: {
      kind: "damage",
      amount: damage,
      targetName: target.name,
      text: `${spell.name} hits for ${damage} damage.`,
    },
  }
}
