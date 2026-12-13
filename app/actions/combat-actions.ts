"use server"

import { db } from "@/lib/db/index"
import { gameSessions, players, inventory } from "@/lib/db/schema"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { parseDifficultyMode, scaleEnemyAc } from "@/lib/game/difficulty"
import { getUserId } from "@/lib/auth"
import { rollInitiative, rollAttack, WEAPON_DAMAGE } from "@/lib/game/combat"
import { roll as rollDice } from "@/lib/game/dice"
import { lookupMonster, defaultMonsterStats } from "@/lib/game/monsters"
import { proficiencyBonus } from "@/lib/game/progression"
import type { Enemy } from "@/lib/game/combat"
import { eq, and } from "drizzle-orm"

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

  return {
    ...player,
  }
}

export async function startCombat(input: StartCombatInput) {
  const player = await requireSessionPlayer(input.session_id)

  // Create enemies from real stat blocks (fuzzy SRD lookup; level-banded
  // defaults for unknown names — no more universal AC 12).
  const enemies: Enemy[] = input.enemyNames.map((name, idx) => {
    const stats = lookupMonster(name) ?? defaultMonsterStats(name, player.level)
    const hpRoll = rollDice({ expression: stats.hitDice, rollType: "generic" })
    const hp = Math.max(1, hpRoll.total)
    return {
      id: `enemy_${idx}`,
      name,
      ac: stats.ac,
      maxHp: hp,
      currentHp: hp,
      initiative: rollInitiative(1),
      damageResistances: [],
      damageImmunities: [],
    }
  })

  // Calculate player initiative
  const dexMod = Math.floor((player.dexterity - 10) / 2)
  const playerInitiative = rollInitiative(dexMod)

  const combatState = {
    session_id: input.session_id,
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
  const player = await requireSessionPlayer(input.session_id)

  if (input.action === "attack" && input.weaponType) {
    // Weapon ownership: the attacker must actually carry the weapon.
    const owned = await db.select({ id: inventory.id }).from(inventory)
      .where(and(eq(inventory.player_id, player.id), eq(inventory.item_type, "weapon")))
    const ownedNames = await db.select({ name: inventory.item_name }).from(inventory)
      .where(eq(inventory.player_id, player.id))
    const hasWeapon = ownedNames.some((row) =>
      row.name.toLowerCase().replace(/[\s-]/g, "").includes(input.weaponType!.toLowerCase().replace(/[\s-]/g, "")),
    )
    if (owned.length > 0 && !hasWeapon) {
      return { success: false, hit: false, message: `You don't carry a ${input.weaponType}.` }
    }

    const weapon = WEAPON_DAMAGE[input.weaponType as keyof typeof WEAPON_DAMAGE] || WEAPON_DAMAGE.longsword
    const strMod = Math.floor((player.strength - 10) / 2)
    const dexMod = Math.floor((player.dexterity - 10) / 2)

    // Use STR for melee, DEX for ranged (simplified)
    const attackMod = ["shortbow", "longbow", "crossbow", "handcrossbow"].includes(input.weaponType) ? dexMod : strMod
    const prof = proficiencyBonus(player.level)

    // Enemy AC from the server-side stat table, never from the client.
    const enemyStats = input.targetEnemyName
      ? (lookupMonster(input.targetEnemyName) ?? defaultMonsterStats(input.targetEnemyName, player.level))
      : defaultMonsterStats("unknown", player.level)
    const [session] = await db
      .select({ story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.id, input.session_id))
      .limit(1)
    const memory = storyMemoryFromDb(
      session?.story_memory,
      createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    )
    const enemyAc = scaleEnemyAc(parseDifficultyMode(memory.player.difficulty), enemyStats.ac)

    // Crypto RNG d20 (lib/game/dice), not Math.random.
    const d20 = rollDice({ expression: "1d20", rollType: "attack" }).total
    const attackRoll = rollAttack(d20, attackMod + prof, enemyAc)

    if (attackRoll.hit) {
      const damageRoll = rollDice({
        expression: `${weapon.numDice}d${weapon.die}+${attackMod}`,
        rollType: "damage",
      })

      const message = `Attack roll: ${d20} + ${attackMod + prof} = ${attackRoll.total} vs AC ${enemyAc} - Hit! Damage: ${damageRoll.total} (${weapon.numDice}d${weapon.die}+${attackMod})`
      return {
        success: true,
        hit: true,
        damage: damageRoll.total,
        message,
      }
    } else if (attackRoll.isMiss) {
      return { success: true, hit: false, message: "Critical Miss! Your attack goes completely wide." }
    } else {
      return { success: true, hit: false, message: `Attack roll: ${d20} + ${attackMod + prof} = ${attackRoll.total} vs AC ${enemyAc} - Miss!` }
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

export async function getRoundSummary(session_id: string) {
  const player = await requireSessionPlayer(session_id)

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
