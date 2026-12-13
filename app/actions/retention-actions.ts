"use server"

import { db } from "@/lib/db/index"
import { aiAuditLog, gameEvents, gameSessions, players } from "@/lib/db/schema"
import { getAnonUserId, getAuthSession } from "@/lib/auth"
import { keepsakeQuote } from "@/lib/game/keepsake-card"
import { consecutiveUtcStreak, utcDayKey } from "@/lib/game/play-streak"
import { and, desc, eq, gte } from "drizzle-orm"

export interface LobbyRecap {
  streak: number
  continuesToday: boolean
  chapterTitle: string | null
  quote: string | null
  characterName: string | null
}

export async function loadLobbyRecap(sessionId: string | null): Promise<LobbyRecap | null> {
  try {
    const userId = (await getAuthSession())?.user?.id ?? (await getAnonUserId())
    if (!userId) return null

    const since = new Date(Date.now() - 400 * 86_400_000)
    const turnRows = await db
      .select({ created_at: aiAuditLog.created_at })
      .from(aiAuditLog)
      .where(
        and(eq(aiAuditLog.user_id, userId), eq(aiAuditLog.kind, "turn"), gte(aiAuditLog.created_at, since)),
      )

    const days = turnRows.map((r) => utcDayKey(r.created_at))
    const { count, continuesToday } = consecutiveUtcStreak(days, new Date())

    let chapterTitle: string | null = null
    let quote: string | null = null
    let characterName: string | null = null

    if (sessionId) {
      let allowed = false
      const [owned] = await db
        .select({ id: gameSessions.id, name: gameSessions.name })
        .from(gameSessions)
        .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.owner_user_id, userId)))
        .limit(1)
      if (owned) {
        allowed = true
        chapterTitle = owned.name
      } else {
        const [member] = await db
          .select({ id: players.id })
          .from(players)
          .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
          .limit(1)
        if (member) {
          allowed = true
          const [session] = await db
            .select({ name: gameSessions.name })
            .from(gameSessions)
            .where(eq(gameSessions.id, sessionId))
            .limit(1)
          chapterTitle = session?.name ?? null
        }
      }

      if (allowed) {
        const [player] = await db
          .select({ character_name: players.character_name })
          .from(players)
          .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
          .limit(1)
        characterName = player?.character_name ?? null

        const [narration] = await db
          .select({ message: gameEvents.message })
          .from(gameEvents)
          .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "narration")))
          .orderBy(desc(gameEvents.created_at))
          .limit(1)
        if (narration?.message) {
          const trimmed = keepsakeQuote(narration.message)
          quote = trimmed || null
        }
      }
    }

    if (count === 0 && !quote) return null

    return { streak: count, continuesToday, chapterTitle, quote, characterName }
  } catch {
    return null
  }
}