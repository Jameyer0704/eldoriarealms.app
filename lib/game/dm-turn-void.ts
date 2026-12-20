import "server-only"

import { asc, eq, inArray } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { grantCredits } from "@/lib/billing/quota"
import { logger } from "@/lib/logger"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { preserveArrivalAfterNarrationFailure } from "@/lib/game/explore/travel-resolve"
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

      const live = (session.story_memory ?? {}) as Record<string, unknown>
      const restoredMemory = preserveArrivalAfterNarrationFailure(
        memoryWithoutTurnSnapshot(snap.memory) as unknown as Record<string, unknown>,
        live,
      )
      const restored =
        parseStoryMemory(restoredMemory) ??
        restoredMemory
      await tx
        .update(gameSessions)
        .set({
          story_memory: restored as unknown as Record<string, unknown>,
          updated_at: new Date(),
        })
        .where(eq(gameSessions.id, input.sessionId))

      const sheet = snap.player
      const keptLocation =
        typeof restoredMemory.location === "string" && restoredMemory.location
          ? restoredMemory.location
          : sheet.location
      await tx
        .update(players)
        .set({
          hit_points: sheet.hit_points,
          max_hit_points: sheet.max_hit_points,
          experience_points: sheet.experience_points,
          level: sheet.level,
          gold: sheet.gold,
          location: keptLocation,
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
/** System rows earlier builds saved when a DM turn failed. */
export function isDmFailureNotice(event: { event_type: string; message: string }): boolean {
  return (
    event.event_type === "system" &&
    /momentarily unavailable|isn't connected yet/.test(event.message)
  )
}

type TailRow = {
  id: string
  event_type: string
  message: string
  player_id: string | null
}

function tailAfterLastNarration(events: TailRow[]): TailRow[] {
  let lastNarration = -1
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].event_type === "narration") {
      lastNarration = i
      break
    }
  }
  return events.slice(lastNarration + 1)
}

/**
 * Rows left by failed turns after the last narration: this player's unanswered
 * player actions, plus legacy failure notices. Other players' rows, dice rolls
 * and moderation reports are kept. With `legacyNoticesOnly`, only the old
 * failure notices are dropped.
 */
export function unansweredFailureIds(
  events: TailRow[],
  playerId: string,
  opts?: { legacyNoticesOnly?: boolean },
): string[] {
  return tailAfterLastNarration(events)
    .filter((e) => {
      if (isDmFailureNotice(e)) return true
      if (opts?.legacyNoticesOnly) return false
      return e.event_type === "player_action" && e.player_id === playerId
    })
    .map((e) => e.id)
}

async function loadTailRows(sessionId: string): Promise<TailRow[]> {
  return db
    .select({
      id: gameEvents.id,
      event_type: gameEvents.event_type,
      message: gameEvents.message,
      player_id: gameEvents.player_id,
    })
    .from(gameEvents)
    .where(eq(gameEvents.session_id, sessionId))
    .orderBy(asc(gameEvents.created_at), asc(gameEvents.id))
}

async function deleteRows(ids: string[]): Promise<void> {
  if (ids.length > 0) await db.delete(gameEvents).where(inArray(gameEvents.id, ids))
}

/**
 * Fallback when the turn snapshot could not be voided: remove the failed
 * player action (and legacy failure notices) so the log never keeps it.
 */
export async function discardUnansweredPlayerAction(sessionId: string, playerId: string): Promise<void> {
  try {
    const rows = await loadTailRows(sessionId)
    await deleteRows(unansweredFailureIds(rows, playerId))
  } catch (err) {
    logger.error("discard_unanswered_player_action_failed", { sessionId, err: String(err) })
  }
}

/**
 * Before recording a player action, drop this player's unanswered attempts
 * left by failed turns (and legacy failure notices), so a retry or a new
 * action replaces the failed attempt instead of stacking player lines.
 * If a dice check is pending after the action, the action itself is kept.
 */
export async function clearFailedAttemptForRetry(sessionId: string, playerId: string): Promise<void> {
  try {
    const rows = await loadTailRows(sessionId)
    const pendingRoll = tailAfterLastNarration(rows).some((e) => e.event_type === "dice_roll")
    await deleteRows(unansweredFailureIds(rows, playerId, { legacyNoticesOnly: pendingRoll }))
  } catch (err) {
    logger.error("clear_failed_attempt_for_retry_failed", { sessionId, err: String(err) })
  }
}
