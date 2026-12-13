"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import {
  isTurnReactionKey,
  toggleTurnReaction,
  type TurnReactionKey,
  type TurnReactions,
} from "@/lib/game/turn-reactions"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function toggleTurnReactionAction(
  sessionId: string,
  eventId: string,
  key: TurnReactionKey,
): Promise<
  | { ok: true; turnReactions: TurnReactions | null; active: TurnReactionKey | null }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "RATE" }
> {
  if (!UUID_RE.test(sessionId) || !UUID_RE.test(eventId) || !isTurnReactionKey(key)) {
    return { ok: false, code: "INVALID" }
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`turn-reaction:${userId}`, { limit: 30, windowSeconds: 60 })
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
    const removing = memory.turnReactions?.[eventId] === key
    if (!removing && !memory.turnReactions?.[eventId]) {
      const [event] = await tx
        .select({ id: gameEvents.id, event_type: gameEvents.event_type })
        .from(gameEvents)
        .where(and(eq(gameEvents.id, eventId), eq(gameEvents.session_id, sessionId)))
        .limit(1)
      if (!event || event.event_type !== "narration") {
        return { ok: false as const, code: "NOT_NARRATION" as const }
      }
    }

    const toggled = toggleTurnReaction(memory.turnReactions, eventId, key)
    if (toggled.code === "FULL") return { ok: false as const, code: "FULL" as const }
    if (toggled.code === "INVALID") return { ok: false as const, code: "INVALID" as const }
    const next = { ...memory, turnReactions: toggled.reactions }
    if (!toggled.reactions) delete next.turnReactions
    await tx
      .update(gameSessions)
      .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))
    return {
      ok: true as const,
      turnReactions: toggled.reactions ?? null,
      active: toggled.active,
    }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}