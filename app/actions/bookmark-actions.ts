"use server"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import {
  applyBookmarkToggle,
  bookmarkContentMode,
  bookmarkExcerpt,
  type StoryBookmark,
} from "@/lib/game/story-bookmarks"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function toggleStoryBookmark(
  sessionId: string,
  eventId: string,
): Promise<
  | { ok: true; bookmarks: StoryBookmark[]; saved: boolean }
  | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "INVALID" | "RATE" }
> {
  if (!UUID_RE.test(sessionId) || !UUID_RE.test(eventId)) {
    return { ok: false, code: "INVALID" }
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`bookmark:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  return db.transaction(async (tx) => {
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
    const existing = memory.bookmarks?.find((row) => row.eventId === eventId)
    if (existing) {
      const toggled = applyBookmarkToggle(memory, existing)
      await tx
        .update(gameSessions)
        .set({
          story_memory: toggled.memory as unknown as Record<string, unknown>,
          updated_at: new Date(),
        })
        .where(eq(gameSessions.id, sessionId))
      return { ok: true as const, bookmarks: toggled.memory.bookmarks ?? [], saved: false }
    }

    const [event] = await tx
      .select({
        id: gameEvents.id,
        event_type: gameEvents.event_type,
        message: gameEvents.message,
        session_id: gameEvents.session_id,
      })
      .from(gameEvents)
      .where(and(eq(gameEvents.id, eventId), eq(gameEvents.session_id, sessionId)))
      .limit(1)
    if (!event || event.event_type !== "narration") {
      return { ok: false as const, code: "NOT_NARRATION" as const }
    }
    const excerpt = bookmarkExcerpt(event.message)
    if (!excerpt) return { ok: false as const, code: "NOT_NARRATION" as const }

    const scene = typeof memory.scene?.where === "string" ? memory.scene.where.slice(0, 80) : ""
    const bookmark: StoryBookmark = {
      id: eventId,
      eventId,
      excerpt,
      scene,
      savedAt: new Date().toISOString(),
      contentMode: bookmarkContentMode(session.content_mode),
    }
    const toggled = applyBookmarkToggle(memory, bookmark)
    if (toggled.code === "FULL") return { ok: false as const, code: "FULL" as const }
    await tx
      .update(gameSessions)
      .set({
        story_memory: toggled.memory as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, bookmarks: toggled.memory.bookmarks ?? [], saved: true }
  })
}