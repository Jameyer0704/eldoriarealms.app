"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { applyFreshPlayerNotes, normalizePlayerNotes } from "@/lib/game/player-notes"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function savePlayerNotesAction(
  sessionId: string,
  notes: string,
): Promise<
  | { ok: true; playerNotes: string | null }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`player-notes:${userId}`, { limit: 20, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }
  const normalized = normalizePlayerNotes(notes)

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
    const next = applyFreshPlayerNotes(memory, normalized.length > 0 ? normalized : null)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, playerNotes: normalized.length > 0 ? normalized : null }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}