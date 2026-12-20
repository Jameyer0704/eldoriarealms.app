import "server-only"

import { asc, eq, inArray } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { grantCredits } from "@/lib/billing/quota"
import { logger } from "@/lib/logger"
import { parseStoryMemory } from "@/lib/game/story-memory"
import {
  memoryWithoutTurnSnapshot,
  rewindEventIds,
  sanitizeTurnSnapshot,
} from "@/lib/game/turn-snapshot"

export interface VoidFailedDmTurnInput {
  sessionId: string
  playerId: string
  turnStamp?: string
  auditId?: string | null
  creditRefund?: number
  billedUserId?: string
}

/** Undo a failed DM call: remove this turn's log rows, restore sheet + memory, void metering. */
export async function voidFailedDmTurn(input: VoidFailedDmTurnInput): Promise<boolean> {
  if (!input.turnStamp) return false
  let refunded = false
  try {
    await db.transaction(async (tx) => {
      const [session] = await tx
        .select({ story_memory: gameSessions.story_memory })
        .from(gameSessions)
        .where(eq(gameSessions.id, input.sessionId))
        .for("update")
      if (!session) return

      const memory = parseStoryMemory(session.story_memory)
      const snap = sanitizeTurnSnapshot(memory?.lastTurn)
      if (!snap || snap.capturedAt !== input.turnStamp) return

      const events = await tx
        .select({
          id: gameEvents.id,
          event_type: gameEvents.event_type,
          created_at: gameEvents.created_at,
        })
        .from(gameEvents)
        .where(eq(gameEvents.session_id, input.sessionId))
        .orderBy(asc(gameEvents.created_at), asc(gameEvents.id))

      const rows = events.map((e) => ({
        id: e.id,
        event_type: e.event_type,
        created_at: e.created_at.toISOString(),
      }))
      const selection = rewindEventIds(rows, snap.priorEventId)
      if (!selection.ok || selection.ids.length === 0) return

      await tx.delete(gameEvents).where(inArray(gameEvents.id, selection.ids))

      const restored =
        parseStoryMemory(memoryWithoutTurnSnapshot(snap.memory)) ??
        memoryWithoutTurnSnapshot(snap.memory)
      await tx
        .update(gameSessions)
        .set({
          story_memory: restored as unknown as Record<string, unknown>,
          updated_at: new Date(),
        })
        .where(eq(gameSessions.id, input.sessionId))

      const sheet = snap.player
      await tx
        .update(players)
        .set({
          hit_points: sheet.hit_points,
          max_hit_points: sheet.max_hit_points,
          experience_points: sheet.experience_points,
          level: sheet.level,
          gold: sheet.gold,
          location: sheet.location,
          spell_slots: sheet.spell_slots,
          spell_slots_max: sheet.spell_slots_max,
          conditions: sheet.conditions,
          is_dying: sheet.is_dying,
          death_save_successes: sheet.death_save_successes,
          death_save_failures: sheet.death_save_failures,
          updated_at: new Date(),
        })
        .where(eq(players.id, input.playerId))

      const keep = new Set(sheet.inventoryIds)
      const items = await tx
        .select({ id: inventory.id })
        .from(inventory)
        .where(eq(inventory.player_id, input.playerId))
      const drop = items.map((row) => row.id).filter((id) => !keep.has(id))
      if (drop.length > 0) {
        await tx.delete(inventory).where(inArray(inventory.id, drop))
      }

      if (input.auditId) {
        await tx.delete(aiAuditLog).where(eq(aiAuditLog.id, input.auditId))
      }
      refunded = true
    })
  } catch (err) {
    logger.error("void_failed_dm_turn_failed", {
      sessionId: input.sessionId,
      err: String(err),
    })
    return false
  }

  if (refunded && input.creditRefund && input.creditRefund > 0 && input.billedUserId) {
    try {
      await grantCredits(input.billedUserId, input.creditRefund)
    } catch (err) {
      logger.error("void_failed_dm_turn_credit_refund_failed", {
        sessionId: input.sessionId,
        err: String(err),
      })
    }
  }
  return refunded
}