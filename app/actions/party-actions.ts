"use server"

import { db } from "@/lib/db/index"
import { gameSessions, players, gameEvents } from "@/lib/db/schema"
import { requireAccountUser, isAdultAccount, isAdultUserId } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { randomUUID } from "crypto"
import {
  joinBlock,
  isKicked,
  parsePartyGate,
  rememberKick,
  withPlayerMuted,
  isPlayerMuted,
  serializeModerationReport,
  parseModerationReport,
  type ReportReason,
} from "@/lib/game/party-gate"
import { createEmptyStoryMemory, parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { checkRateLimit } from "@/lib/security/rate-limit"

export async function assertCanJoinSession(
  session: {
    id: string
    content_mode: string | null
    story_memory: unknown
  },
  userId: string,
): Promise<void> {
  const gate = parsePartyGate(
    session.story_memory && typeof session.story_memory === "object"
      ? (session.story_memory as { partyGate?: unknown }).partyGate
      : null,
  )
  const adult = await isAdultUserId(userId)
  const signedInAdult = adult && (await isAdultAccount())
  const block = joinBlock({
    contentMode: session.content_mode,
    adult: signedInAdult,
    kicked: isKicked(gate, userId),
  })
  if (block === "kicked") throw new Error("PARTY_KICKED")
  if (block === "age") throw new Error("PARTY_AGE_REQUIRED")
}

async function requireHost(sessionId: string) {
  const { id: userId } = await requireAccountUser()
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  if (!session) return { ok: false as const, code: "NOT_FOUND" }
  if (session.owner_user_id !== userId) return { ok: false as const, code: "NOT_HOST" }
  return { ok: true as const, userId, session }
}

async function hostStoryMemory(sessionId: string, hostUserId: string): Promise<StoryMemory> {
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  const [hostPlayer] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, hostUserId)))
    .limit(1)
  const meta = hostPlayer ? characterMetaFromConditions(hostPlayer.conditions ?? undefined) : null
  const fallback = createEmptyStoryMemory({
    pronouns: meta?.pronouns ?? "she/her",
    loveInterest: meta?.loveInterest ?? "anyone",
  })
  if (!session) return fallback
  return parseStoryMemory(session.story_memory) ?? fallback
}

export async function kickPlayer(
  sessionId: string,
  playerId: string,
): Promise<{ ok: true } | { ok: false; code: string }> {
  const { id: userId } = await requireAccountUser()
  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "NOT_HOST" }

    const [target] = await tx
      .select()
      .from(players)
      .where(and(eq(players.id, playerId), eq(players.session_id, sessionId)))
    if (!target) return { ok: false as const, code: "NOT_FOUND" }
    if (target.user_id === userId) return { ok: false as const, code: "SELF" }

    if (target.user_id) {
      const base = await hostStoryMemory(sessionId, userId)
      const nextMemory = {
        ...base,
        partyGate: rememberKick(base.partyGate ?? { kickedUserIds: [] }, target.user_id),
      }
      await tx
        .update(gameSessions)
        .set({
          story_memory: nextMemory as unknown as Record<string, unknown>,
          updated_at: new Date(),
        })
        .where(eq(gameSessions.id, sessionId))
    }

    const ordered = await tx
      .select({ id: players.id })
      .from(players)
      .where(eq(players.session_id, sessionId))
      .orderBy(players.created_at)

    await tx.delete(players).where(eq(players.id, target.id))

    const remaining = ordered.filter((p) => p.id !== target.id)
    if (remaining.length > 0) {
      const idx = ordered.findIndex((p) => p.id === target.id)
      const nextIdx = idx >= 0 ? (idx + 1) % ordered.length : 0
      const nextId = remaining.find((p) => p.id === ordered[nextIdx]?.id)?.id ?? remaining[0]?.id
      if (nextId) {
        await tx
          .update(gameSessions)
          .set({ current_turn_player_id: nextId, updated_at: new Date() })
          .where(eq(gameSessions.id, sessionId))
      }
    }

    await tx.insert(gameEvents).values({
      id: randomUUID(),
      session_id: sessionId,
      event_type: "system",
      message: `${target.character_name || "A player"} left the party.`,
    })

    return { ok: true as const }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}

export async function setPlayerMuted(
  sessionId: string,
  playerId: string,
  muted: boolean,
): Promise<{ ok: true } | { ok: false; code: string }> {
  const host = await requireHost(sessionId)
  if (!host.ok) return host

  const [target] = await db
    .select()
    .from(players)
    .where(and(eq(players.id, playerId), eq(players.session_id, sessionId)))
  if (!target) return { ok: false, code: "NOT_FOUND" }
  if (target.user_id === host.userId) return { ok: false, code: "SELF" }

  await db
    .update(players)
    .set({
      conditions: withPlayerMuted(Array.isArray(target.conditions) ? target.conditions : [], muted),
      updated_at: new Date(),
    })
    .where(eq(players.id, target.id))

  revalidatePath(`/game/${sessionId}`)
  return { ok: true }
}

export async function reportTable(
  sessionId: string,
  input: {
    target: "player" | "room"
    targetPlayerId?: string | null
    reason: ReportReason
    note?: string
  },
): Promise<{ ok: true } | { ok: false; code: string }> {
  const { id: userId } = await requireAccountUser()
  const [reporter] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
  if (!reporter) return { ok: false, code: "NOT_PLAYER" }

  const rate = await checkRateLimit(`report:${userId}`, { limit: 5, windowSeconds: 3600 })
  if (!rate.allowed) return { ok: false, code: "RATE_LIMITED" }

  const serialized = serializeModerationReport({
    v: 1,
    target: input.target,
    targetPlayerId: input.target === "player" ? (input.targetPlayerId ?? null) : null,
    reason: input.reason,
    note: input.note ?? "",
  })
  if (!parseModerationReport(serialized)) return { ok: false, code: "INVALID_REPORT" }

  if (input.target === "player" && input.targetPlayerId) {
    const [target] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.id, input.targetPlayerId), eq(players.session_id, sessionId)))
    if (!target) return { ok: false, code: "NOT_FOUND" }
  }

  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id: sessionId,
    player_id: reporter.id,
    event_type: "moderation_report",
    message: serialized,
  })

  return { ok: true }
}

export { isPlayerMuted }