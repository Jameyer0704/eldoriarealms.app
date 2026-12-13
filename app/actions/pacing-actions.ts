"use server"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { applyFreshPacingNote, pacingNoteDecision } from "@/lib/game/pacing-note"
import { applyFreshDmLength, parseDmLength, type DmLength } from "@/lib/game/dm-length"
import { revalidatePath } from "next/cache"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function savePacingNote(
  sessionId: string,
  rawNote: string,
): Promise<
  | { ok: true; pacingNote: string | null }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "FICTION_LIMIT" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`pacing:${userId}`, { limit: 20, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }
  const decision = pacingNoteDecision(rawNote)
  if (decision.blocked) return { ok: false, code: "FICTION_LIMIT" }

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    const isOwner = session.owner_user_id === userId
    const [seat] = await tx
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .limit(1)
    if (!isOwner && !seat) return { ok: false as const, code: "FORBIDDEN" as const }
    const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const next = applyFreshPacingNote(memory, decision.note)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, pacingNote: decision.note ?? null }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}

export async function saveDmLength(
  sessionId: string,
  rawLength: string,
): Promise<
  | { ok: true; dmLength: DmLength }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const length = parseDmLength(rawLength)
  if (!length) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`dm-length:${userId}`, { limit: 20, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "FORBIDDEN" as const }
    const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const next = applyFreshDmLength(memory, length)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, dmLength: length }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}