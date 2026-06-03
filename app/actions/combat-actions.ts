"use server"

import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { rollInitiative, rollAttack, WEAPON_DAMAGE } from "@/lib/game/combat"
import { roll as rollDice } from "@/lib/game/dice"
import type { Enemy } from "@/lib/game/combat"
import { eq, and } from "drizzle-orm"

interface StartCombatInput {
  sessionId: string
  enemyNames: string[]
}

interface CombatActionInput {
  sessionId: string
  action: "attack" | "spell" | "ability" | "dodge" | "disengage" | "help"
  targetEnemyId?: string
  weaponType?: string
}

async function requireSessionPlayer(sessionId: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.userId, userId)
    ))
  
  if (!player) {
    throw new Error("Player not found in this session")
  }
  
  return {
    ...player,
    character_name: player.characterName,
    hit_points: player.hitPoints,
    max_hit_points: player.maxHitPoints,
    armor_class: player.armorClass,
  }
}

export async function startCombat(input: StartCombatInput) {
  const player = await requireSessionPlayer(input.sessionId)

  // Create enemies
  const enemies: Enemy[] = input.enemyNames.map((name, idx) => {
    const roll = rollDice({ expression: "1d8+2", rollType: "generic" })
    return {
      id: `enemy_${idx}`,
      name,
      ac: 12 + Math.floor(Math.random() * 3), // AC 12-14
      maxHp: roll.total,
      currentHp: roll.total,
      initiative: rollInitiative(1),
      damageResistances: [],
      damageImmunities: [],
    }
  })

  // Calculate player initiative
  const dexMod = Math.floor((player.dexterity - 10) / 2)
  const playerInitiative = rollInitiative(dexMod)

  // Store combat state (in real app, would persist to DB)
  const combatState = {
    sessionId: input.sessionId,
    round: 1,
    turnCount: 0,
    playerInitiative,
    enemies,
    currentTurn: playerInitiative >= Math.max(...enemies.map((e) => e.initiative)) ? "player" : "enemy",
    log: [`Combat started! Initiative: Player ${playerInitiative} vs Enemies [${enemies.map((e) => `${e.name}: ${e.initiative}`).join(", ")}]`],
  }

  return {
    success: true,
    combat: combatState,
    message: `Combat started! You rolled ${playerInitiative} for initiative. ${
      combatState.currentTurn === "player"
        ? "You act first!"
        : `${enemies[0].name} acts first with initiative ${enemies[0].initiative}`
    }`,
  }
}

export async function performCombatAction(input: CombatActionInput) {
  const player = await requireSessionPlayer(input.sessionId)

  if (input.action === "attack" && input.targetEnemyId && input.weaponType) {
    const weapon = WEAPON_DAMAGE[input.weaponType as keyof typeof WEAPON_DAMAGE] || WEAPON_DAMAGE.longsword
    const strMod = Math.floor((player.strength - 10) / 2)
    const dexMod = Math.floor((player.dexterity - 10) / 2)

    // Use STR for melee, DEX for ranged (simplified)
    const attackMod = ["shortbow", "longbow", "crossbow", "handcrossbow"].includes(input.weaponType) ? dexMod : strMod

    const d20 = Math.floor(Math.random() * 20) + 1
    const attackRoll = rollAttack(d20, attackMod + 2, 12) // proficiency +2, enemy AC 12

    if (attackRoll.hit) {
      const damageRoll = rollDice({
        expression: `${weapon.numDice}d${weapon.die}+${attackMod}`,
        rollType: "damage",
      })

      const message = `Attack roll: ${d20} + ${attackMod} = ${attackRoll.total} vs AC 12 - Hit! Damage: ${damageRoll.total} (${weapon.numDice}d${weapon.die}+${attackMod})`
      return {
        success: true,
        hit: true,
        damage: damageRoll.total,
        message,
      }
    } else if (attackRoll.isMiss) {
      return { success: true, hit: false, message: "Critical Miss! Your attack goes completely wide." }
    } else {
      return { success: true, hit: false, message: `Attack roll: ${d20} + ${attackMod} = ${attackRoll.total} vs AC 12 - Miss!` }
    }
  }

  if (input.action === "dodge") {
    return {
      success: true,
      message: "You take the Dodge action. Attack rolls against you have disadvantage until your next turn, and you have advantage on DEX saves.",
    }
  }

  if (input.action === "disengage") {
    return {
      success: true,
      message: "You take the Disengage action. Opportunity attacks against you are made with disadvantage this turn.",
    }
  }

  if (input.action === "help") {
    return {
      success: true,
      message: "You take the Help action. Your ally has advantage on their next ability check within 1 minute.",
    }
  }

  return { success: false, message: "Unknown action" }
}

export async function getRoundSummary(sessionId: string) {
  const player = await requireSessionPlayer(sessionId)

  return {
    roundInfo: `Combat is ongoing. It's currently your turn.`,
    availableActions: [
      {
        label: "Attack",
        action: "attack",
        weapons: ["longsword", "shortsword", "dagger", "shortbow", "longbow"],
      },
      { label: "Dodge", action: "dodge" },
      { label: "Disengage", action: "disengage" },
      { label: "Help", action: "help" },
    ],
    playerStats: {
      name: player.character_name,
      hp: player.hit_points,
      maxHp: player.max_hit_points,
      ac: player.armor_class,
    },
  }
}
