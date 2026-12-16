"use server"

import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { applyFreshPlayerNotes } from "@/lib/game/player-notes"
import { getUserId } from "@/lib/auth"
import { parseStoryMemory } from "@/lib/game/story-memory"
import {
  memoryWithoutTurnSnapshot,
  rewindEventIds,
  fallbackRewindEventIds,
  rewindAlreadySpent,
  markRewindSpent,
} from "@/lib/game/turn-snapshot"
import { eq, and, asc, inArray, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export async function rewindLastTurn(
  sessionId: string,
): Promise<
  | { ok: true; removedEventIds: string[] }
  | { ok: false; code: "NOT_FOUND" | "NOT_OWNER" | "NOT_SOLO" | "NOT_PLAYING" | "NO_TURN" | "STALE" }
> {
  const userId = await getUserId()

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "NOT_OWNER" as const }
    if (session.status !== "playing") return { ok: false as const, code: "NOT_PLAYING" as const }
    if (session.max_players !== 1) return { ok: false as const, code: "NOT_SOLO" as const }

    const seats = await tx
      .select({ id: players.id, user_id: players.user_id })
      .from(players)
      .where(eq(players.session_id, sessionId))
    if (seats.length !== 1 || seats[0].user_id !== userId) {
      return { ok: false as const, code: "NOT_SOLO" as const }
    }
    const playerId = seats[0].id

    const events = await tx
      .select({
        id: gameEvents.id,
        event_type: gameEvents.event_type,
        created_at: gameEvents.created_at,
      })
      .from(gameEvents)
      .where(eq(gameEvents.session_id, sessionId))
      .orderBy(asc(gameEvents.created_at), asc(gameEvents.id))

    const rows = events.map((e) => ({
      id: e.id,
      event_type: e.event_type,
      created_at: e.created_at.toISOString(),
    }))

    const parsed = parseStoryMemory(session.story_memory)
    const snap = parsed?.lastTurn
    if (!snap && rewindAlreadySpent(session.story_memory)) {
      return { ok: false as const, code: "NO_TURN" as const }
    }

    const selection = snap
      ? rewindEventIds(rows, snap.priorEventId)
      : fallbackRewindEventIds(rows)
    if (!selection.ok) return { ok: false as const, code: selection.code }

    if (snap && selection.ok) {
      const restored = parseStoryMemory(memoryWithoutTurnSnapshot(snap.memory))
      // A narrator rewind cannot undo an intervening authored choice, outing,
      // or dice result. Fail before changing the sheet, inventory or events.
      if (JSON.stringify(parsed?.tideglass) !== JSON.stringify(restored?.tideglass)) {
        return { ok: false as const, code: "STALE" as const }
      }
      const memoryToSave = restored ?? (parsed ? memoryWithoutTurnSnapshot(parsed) : null)
      if (memoryToSave) {
        // Reader preferences (including fade-to-black) are not story effects.
        memoryToSave.player = { ...memoryToSave.player, craft: parsed?.player.craft }
        await tx
          .update(gameSessions)
          .set({
            story_memory: markRewindSpent(
              applyFreshPlayerNotes(memoryToSave, parsed?.playerNotes),
            ) as unknown as Record<string, unknown>,
            updated_at: new Date(),
          })
          .where(eq(gameSessions.id, sessionId))
      }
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
        .where(eq(players.id, playerId))

      const keep = new Set(sheet.inventoryIds)
      const items = await tx.select({ id: inventory.id }).from(inventory).where(eq(inventory.player_id, playerId))
      const drop = items.map((row) => row.id).filter((id) => !keep.has(id))
      if (drop.length > 0) {
        await tx.delete(inventory).where(inArray(inventory.id, drop))
      }
    } else if (parsed) {
      await tx
        .update(gameSessions)
        .set({
          story_memory: markRewindSpent(parsed) as unknown as Record<string, unknown>,
          updated_at: new Date(),
        })
        .where(eq(gameSessions.id, sessionId))
    }

    if (selection.ids.length > 0) {
      await tx.delete(gameEvents).where(
        and(
          inArray(gameEvents.id, selection.ids),
          sql`${gameEvents.event_type} <> 'moderation_report'`,
        ),
      )
    }

    return { ok: true as const, removedEventIds: selection.ids }
  })

  if (result.ok) {
    revalidatePath(`/game/${sessionId}`, "page")
  }

  return result
}
