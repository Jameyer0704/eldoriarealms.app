"use server"

import { randomInt, randomUUID } from "node:crypto"
import { activeEncounter } from "@/lib/game/explore/combat-memory"
import { courtArrival } from "@/lib/game/court-arrival"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { and, eq, inArray, or, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requirePlayUser } from "@/lib/auth"
import { isGuestEmail } from "@/lib/auth/guest-session"
import { assertGuestTurnAllowed, GUEST_TURN_LIMIT } from "@/lib/billing/guest-turns"
import { recordAiCall } from "@/lib/billing/quota"
import { user } from "@/lib/db/schema"
import { db } from "@/lib/db"
import { gameSessions, players, gameEvents } from "@/lib/db/schema"
import { beginCourt, readCourtRecord } from "@/lib/game/court-record"
import { recoverCourt } from "@/lib/game/court-postscript"
import { sanitizeTurnSnapshot } from "@/lib/game/turn-snapshot"
import { moveTide, readTide, tideView, lastTideStep, isTideComplete } from "@/lib/game/tideglass"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { parseOutingAction } from "@/lib/game/harbor-outing"
import { stops } from "@/lib/game/world-view"

const inputSchema = z
  .object({
    sessionId: z.string().uuid(),
    step: z.number().int().min(0).max(lastTideStep),
    action: z.string().max(20),
  })
  .strict()

export async function chooseTide(input: z.infer<typeof inputSchema>) {
  const { id: userId } = await requirePlayUser()
  const { sessionId, step, action } = inputSchema.parse(input)
  const [actor] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId))
  const guest = isGuestEmail(actor?.email)
  if (guest) {
    try {
      await assertGuestTurnAllowed(userId)
    } catch (err) {
      if (err instanceof Error && err.message === GUEST_TURN_LIMIT) throw err
      throw new Error(GUEST_TURN_LIMIT)
    }
  }
  const rate = await checkRateLimit(`tideglass:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) throw new Error("RATE")

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.owner_user_id, userId)))
      .for("update")
    const raw = session?.story_memory
    const current = readTide(raw?.tideglass)
    if (
      !session ||
      session.max_players !== 1 ||
      session.status !== "playing" ||
      raw?.archivedAt ||
      activeEncounter(raw) ||
      raw?.starterScenarioId !== "sunken-court" ||
      !current
    )
      throw new Error("UNAVAILABLE")
    const [hero] = await tx
      .select()
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    if (!hero?.character_name) throw new Error("HERO_REQUIRED")
    // A retry following a lost acknowledgement must never roll a second die.
    if (step !== current.moves.length) return { stale: true, save: current }
    const visit = parseOutingAction(action)
    if (visit ? visit.revision !== (current.outing?.revision ?? 0) :
        current.outing && current.outing.at !== "story") return { stale: true, save: current }
    const save = moveTide(current, action, () => randomInt(1, 21))
    if (!save) throw new Error("INVALID_CHOICE")
    const now = new Date()
    await tx
      .update(gameSessions)
      .set({
        story_memory: {
          ...raw,
          ...(raw?.lastTurn ? { lastTurn: undefined, rewindSpent: true } : {}),
          tideglass: save,
          ...(isTideComplete(save) ? { courtRecord: beginCourt(save) } : {}),
        },
        updated_at: now,
      })
      .where(eq(gameSessions.id, sessionId))
    await tx
      .update(players)
      .set({ location: save.outing && save.outing.at !== "story" ? stops[save.outing.at] : tideView(save).place, updated_at: now })
      .where(eq(players.id, hero.id))
    // An existing free-play conversation suppresses the normal opening stream.
    // Add the saved arrival once without erasing the conversation or billing a turn.
    const arrival = isTideComplete(save) && courtArrival(save)
    if (raw?.lastTurn && !arrival) {
      const location = save.outing && save.outing.at !== "story" ? stops[save.outing.at] : tideView(save).place
      await tx.insert(gameEvents).values({
        id: randomUUID(), session_id: sessionId, player_id: hero.id, event_type: "system",
        message: "Tideglass quest resumed · " + location,
      })
    }
    if (arrival) {
      const [prior] = await tx.select({ id: gameEvents.id }).from(gameEvents)
        .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "narration"))).limit(1)
      if (prior) {
        const [scene, options] = arrival.fallback.split("[CHOICES]")
        await tx.insert(gameEvents).values({
          id: randomUUID(), session_id: sessionId, player_id: hero.id, event_type: "narration",
          message: encodeNarrationMessage(scene.trim(), options?.trim().split("\n") ?? []),
        })
      }
    }
    return { stale: false, save }
  })
  if (guest && !result.stale) {
    await recordAiCall({ userId, kind: "turn", sessionId, actionHash: "tideglass" })
  }
  revalidatePath("/")
  return result
}

// Pre-checkpoint saves need a single replay. The caller supplies only the
// session ID. Lock and reread the owner's save before deriving either state.
export async function restoreCourtRecord(sessionId: string) {
  const { id: userId } = await requirePlayUser()
  const id = z.string().uuid().parse(sessionId)
  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(
        and(
          eq(gameSessions.id, id),
          eq(gameSessions.owner_user_id, userId),
          eq(gameSessions.max_players, 1),
          eq(gameSessions.status, "playing"),
        ),
      )
      .for("update")
    const raw = session?.story_memory
    const save = readTide(raw?.tideglass)
    if (
      !raw ||
      raw.archivedAt ||
      raw.starterScenarioId !== "sunken-court" ||
      !save ||
      !isTideComplete(save)
    )
      throw new Error("UNAVAILABLE")
    const existing = readCourtRecord(raw.courtRecord, save)
    if (existing) return existing
    if (raw.courtRecord != null) throw new Error("UNRECOGNIZED_COURT_RECORD")
    const [hero] = await tx
      .select({ id: players.id, name: players.character_name })
      .from(players)
      .where(and(eq(players.session_id, id), eq(players.user_id, userId)))
    if (!hero?.name) throw new Error("HERO_REQUIRED")

    const snap = sanitizeTurnSnapshot(raw.lastTurn)
    const history = await tx
      .select({
        id: gameEvents.id,
        event_type: gameEvents.event_type,
        player_id: gameEvents.player_id,
        message: sql<string>`case when ${gameEvents.event_type} = 'player_action' then ${gameEvents.message}
        when ${gameEvents.message} ~ '[^[:space:]]' then 'confirmed' else '' end`,
      })
      .from(gameEvents)
      .where(
        and(
          eq(gameEvents.session_id, id),
          or(
            inArray(gameEvents.event_type, ["player_action", "narration"]),
            snap?.priorEventId ? eq(gameEvents.id, snap.priorEventId) : undefined,
          ),
        ),
      )
      .orderBy(gameEvents.created_at, gameEvents.id)
    const courtRecord = recoverCourt(save, history, hero.id, hero.name)
    const next = { ...raw, courtRecord } as Record<string, unknown>
    if (snap && !snap.memory.courtRecord) {
      const boundary =
        snap.priorEventId === null ? 0 : history.findIndex((e) => e.id === snap.priorEventId) + 1
      if (boundary || snap.priorEventId === null) {
        const before = recoverCourt(save, history.slice(0, boundary), hero.id, hero.name)
        next.lastTurn = { ...snap, memory: { ...snap.memory, courtRecord: before } }
      }
    }
    // Avoid changing last-played order or touching private notes.
    await tx.update(gameSessions).set({ story_memory: next }).where(eq(gameSessions.id, id))
    return courtRecord
  })
}
