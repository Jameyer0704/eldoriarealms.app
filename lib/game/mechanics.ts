import { sql } from "@/lib/db"
import type { GameMechanic } from "@/lib/game/engine-types"
import { shouldLevelUp, rollHitPointIncrease } from "@/lib/game/progression"

export async function applyMechanics(sessionId: string, mechanics: GameMechanic[]): Promise<void> {
  for (const mechanic of mechanics) {
    if (mechanic.type === "xp") {
      const [player] = await sql`
        UPDATE players
        SET experience_points = experience_points + ${mechanic.amount}
        WHERE id = ${mechanic.playerId} AND session_id = ${sessionId}
        RETURNING *
      `

      if (player && shouldLevelUp(player.level, player.experience_points)) {
        const hpIncrease = rollHitPointIncrease(player.constitution)
        await sql`
          UPDATE players
          SET level = level + 1,
              max_hit_points = max_hit_points + ${hpIncrease},
              hit_points = hit_points + ${hpIncrease}
          WHERE id = ${mechanic.playerId}
        `
      }
    }

    if (mechanic.type === "damage") {
      await sql`
        UPDATE players
        SET hit_points = GREATEST(0, hit_points - ${mechanic.amount})
        WHERE id = ${mechanic.playerId} AND session_id = ${sessionId}
      `
    }

    if (mechanic.type === "healing") {
      await sql`
        UPDATE players
        SET hit_points = LEAST(max_hit_points, hit_points + ${mechanic.amount})
        WHERE id = ${mechanic.playerId} AND session_id = ${sessionId}
      `
    }

    if (mechanic.type === "gold") {
      await sql`
        UPDATE players
        SET gold = GREATEST(0, gold + ${mechanic.amount})
        WHERE id = ${mechanic.playerId} AND session_id = ${sessionId}
      `
    }

    if (mechanic.type === "location") {
      await sql`
        UPDATE players
        SET location = ${mechanic.location}
        WHERE id = ${mechanic.playerId} AND session_id = ${sessionId}
      `
    }
  }
}

