"use server"

import { db } from "@/lib/db/index"
import { gameSessions, players, inventory } from "@/lib/db/schema"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { parseDifficultyMode, scaleEnemyAc } from "@/lib/game/difficulty"
import { getUserId } from "@/lib/auth"
import { rollInitiative, rollAttack, weaponAttack, weaponKey, WEAPON_DAMAGE } from "@/lib/game/combat"
import { roll as rollDice } from "@/lib/game/dice"
import { lookupMonster, defaultMonsterStats } from "@/lib/game/monsters"
import { abilityModifier, proficiencyBonus } from "@/lib/game/progression"
import type { Enemy } from "@/lib/game/combat"
import { eq, and, gt } from "drizzle-orm"

interface StartCombatInput {
  session_id: string
  enemyNames: string[]
}

interface CombatActionInput {
  session_id: string
  action: "attack" | "spell" | "ability" | "dodge" | "disengage" | "help"
  targetEnemyId?: string
  /** Enemy name — resolved against the monster table server-side for AC. */
  targetEnemyName?: string
  weaponType?: string
}

async function requireSessionPlayer(session_id: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))

  if (!player) {
    throw new Error("Player not found in this session")
  }

  return player
}

async function carriedWeapons(playerId: string) {
  const rows = await db.select({ name: inventory.item_name }).from(inventory)
    .where(and(eq(inventory.player_id, playerId), eq(inventory.item_type, "weapon"), gt(inventory.quantity, 0)))
  const weapons = rows.map(row => weaponKey(row.name)).filter(key => Object.hasOwn(WEAPON_DAMAGE, key))
  return [...new Set([...weapons, "unarmed"])]
}

async function combatDifficulty(sessionId: string) {
  const [session] = await db.select({ story_memory: gameSessions.story_memory })
    .from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  const memory = storyMemoryFromDb(
    session?.story_memory,
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
  )
  return parseDifficultyMode(memory.player.difficulty)
}

export async function startCombat(input: StartCombatInput) {
  const player = await requireSessionPlayer(input.session_id)
  if (player.is_dying || player.hit_points <= 0) throw new Error("COMBAT_UNAVAILABLE")
  if (!input.enemyNames.length) throw new Error("An encounter needs an enemy.")
  const difficulty = await combatDifficulty(input.session_id)

  // Create enemies from real stat blocks (fuzzy SRD lookup; level-banded
  // defaults for unknown names — no more universal AC 12).
  const enemies: Enemy[] = input.enemyNames.map((name, idx) => {
    const stats = lookupMonster(name) ?? defaultMonsterStats(name, player.level)
    const hpRoll = rollDice({ expression: stats.hitDice, rollType: "generic" })
    const hp = Math.max(1, hpRoll.total)
    return {
      id: `enemy_${idx}`,
      name,
      ac: scaleEnemyAc(difficulty, stats.ac),
      maxHp: hp,
      currentHp: hp,
      initiative: rollInitiative(1),
      damageResistances: [],
      damageImmunities: [],
    }
  })

  // Calculate player initiative
  const dexMod = abilityModifier(player.dexterity)
  const playerInitiative = rollInitiative(dexMod)

  const firstEnemy = enemies.reduce((a, b) => b.initiative > a.initiative ? b : a)
  const combatState = {
    session_id: input.session_id,
    round: 1,
    turnCount: 0,
    playerInitiative,
    enemies,
    currentTurn: playerInitiative >= firstEnemy.initiative ? "player" : "enemy",
    log: [`Combat started! Initiative: Player ${playerInitiative} vs Enemies [${enemies.map((e) => `${e.name}: ${e.initiative}`).join(", ")}]`],
  }

  return {
    success: true,
    combat: combatState,
    message: `Combat started! You rolled ${playerInitiative} for initiative. ${
      combatState.currentTurn === "player"
        ? "You act first!"
        : `${firstEnemy.name} acts first with initiative ${firstEnemy.initiative}`
    }`,
  }
}

export async function performCombatAction(input: CombatActionInput) {
  const player = await requireSessionPlayer(input.session_id)

  if (player.is_dying || player.hit_points <= 0) {
    return { success: false, hit: false, message: "You cannot act while down." }
  }

  if (input.action === "attack") {
    const key = weaponKey(input.weaponType ?? "unarmed")
    if (!(await carriedWeapons(player.id)).includes(key)) {
      return { success: false, hit: false, message: "You don't carry that weapon." }
    }

    // Enemy AC from the server-side stat table, never from the client.
    const enemyStats = input.targetEnemyName
      ? (lookupMonster(input.targetEnemyName) ?? defaultMonsterStats(input.targetEnemyName, player.level))
      : defaultMonsterStats("unknown", player.level)
    const enemyAc = scaleEnemyAc(await combatDifficulty(input.session_id), enemyStats.ac)
    const d20 = rollDice({ expression: "1d20", rollType: "attack" }).total
    const weapon = weaponAttack(key, abilityModifier(player.strength), abilityModifier(player.dexterity), d20 === 20)!
    const attack = rollAttack(d20, weapon.modifier + proficiencyBonus(player.level), enemyAc)
    const summary = `Attack roll: ${d20} ${attack.modifier < 0 ? "-" : "+"} ${Math.abs(attack.modifier)} = ${attack.total} vs AC ${enemyAc}`
    if (!attack.hit) {
      return { success: true, hit: false, message: `${summary} - ${attack.isMiss ? "Critical miss!" : "Miss!"}` }
    }
    const damage = Math.max(1, rollDice({ expression: weapon.damage, rollType: "damage" }).total)
    return {
      success: true,
      hit: true,
      damage,
      message: `${summary} - ${attack.critical ? "Critical hit!" : "Hit!"} Damage: ${damage} (${weapon.damage})`,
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
      message: "You take the Disengage action. Your movement does not provoke opportunity attacks this turn.",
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

export async function getRoundSummary(session_id: string) {
  const player = await requireSessionPlayer(session_id)

  const down = player.is_dying || player.hit_points <= 0
  return {
    roundInfo: down ? "Resolve your death saves before acting." : "It’s your turn.",
    availableActions: down ? [] : [
      {
        label: "Attack",
        action: "attack",
        weapons: await carriedWeapons(player.id),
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
