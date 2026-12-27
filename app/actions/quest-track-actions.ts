"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { setTrackedQuestId } from "@/lib/game/quests/progress"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function persistTrackedQuestAction(
  sessionId: string,
  questId: string | null,
): Promise<{ ok: true; trackedQuestId: string | null } | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  if (questId !== null && (typeof questId !== "string" || !questId.trim() || questId.length > 80)) {
    return { ok: false, code: "INVALID" }
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`quest-track:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    const [seat] = await tx
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .limit(1)
    if (!seat && session.owner_user_id !== userId) {
      return { ok: false as const, code: "FORBIDDEN" as const }
    }
    const raw =
      session.story_memory && typeof session.story_memory === "object"
        ? (session.story_memory as Record<string, unknown>)
        : {}
    const next = setTrackedQuestId(raw, questId)
    await tx
      .update(gameSessions)
      .set({ story_memory: next, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, trackedQuestId: questId }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}
