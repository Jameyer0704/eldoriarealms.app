import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import type { GameMechanic } from "@/lib/game/engine-types"
import { shouldLevelUp, rollHitPointIncrease } from "@/lib/game/progression"
import { eq, and, sql } from "drizzle-orm"

export async function applyMechanics(sessionId: string, mechanics: GameMechanic[]): Promise<void> {
  for (const mechanic of mechanics) {
    if (mechanic.type === "xp") {
      const [player] = await db.update(players)
        .set({ 
          experience: sql`${players.experience} + ${mechanic.amount}` 
        })
        .where(and(
          eq(players.id, mechanic.playerId),
          eq(players.sessionId, sessionId)
        ))
        .returning()

      if (player && shouldLevelUp(player.level, player.experience)) {
        const hpIncrease = rollHitPointIncrease(player.constitution)
        await db.update(players)
          .set({
            level: sql`${players.level} + 1`,
            maxHitPoints: sql`${players.maxHitPoints} + ${hpIncrease}`,
            hitPoints: sql`${players.hitPoints} + ${hpIncrease}`,
          })
          .where(eq(players.id, mechanic.playerId))
      }
    }

    if (mechanic.type === "damage") {
      await db.update(players)
        .set({
          hitPoints: sql`GREATEST(0, ${players.hitPoints} - ${mechanic.amount})`,
        })
        .where(and(
          eq(players.id, mechanic.playerId),
          eq(players.sessionId, sessionId)
        ))
    }

    if (mechanic.type === "healing") {
      await db.update(players)
        .set({
          hitPoints: sql`LEAST(${players.maxHitPoints}, ${players.hitPoints} + ${mechanic.amount})`,
        })
        .where(and(
          eq(players.id, mechanic.playerId),
          eq(players.sessionId, sessionId)
        ))
    }

    if (mechanic.type === "gold") {
      await db.update(players)
        .set({
          gold: sql`GREATEST(0, ${players.gold} + ${mechanic.amount})`,
        })
        .where(and(
          eq(players.id, mechanic.playerId),
          eq(players.sessionId, sessionId)
        ))
    }

    if (mechanic.type === "location") {
      await db.update(players)
        .set({ location: mechanic.location })
        .where(and(
          eq(players.id, mechanic.playerId),
          eq(players.sessionId, sessionId)
        ))
    }
  }
}
