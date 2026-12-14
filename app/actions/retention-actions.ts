"use server"

import { db } from "@/lib/db/index"
import { aiAuditLog, gameEvents, gameSessions, players } from "@/lib/db/schema"
import { getAnonUserId, getAuthSession } from "@/lib/auth"
import { keepsakeQuote } from "@/lib/game/keepsake-card"
import { quoteShareState } from "@/lib/game/quote-share"
import { consecutiveUtcStreak, utcDayKey } from "@/lib/game/play-streak"
import { buildContinueAdventureView, type ContinueAdventureView } from "@/lib/game/continue-adventure"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { heroPortraitAssetKey } from "@/components/game/hero-portrait"
import { and, desc, eq, gte, sql } from "drizzle-orm"

export interface LobbyRecap {
  streak: number
  continuesToday: boolean
  chapterTitle: string | null
  quote: string | null
  characterName: string | null
  continueAdventure: ContinueAdventureView | null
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
    let continueAdventure: ContinueAdventureView | null = null

    if (sessionId) {
      let allowed = false
      let sessionStatus = "playing"
      let storyMemoryRaw: Record<string, unknown> | null = null
      let contentMode: "standard" | "mature" = "standard"

      const [owned] = await db
        .select({
          id: gameSessions.id,
          name: gameSessions.name,
          status: gameSessions.status,
          story_memory: gameSessions.story_memory,
          content_mode: gameSessions.content_mode,
        })
        .from(gameSessions)
        .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.owner_user_id, userId)))
        .limit(1)
      if (owned) {
        allowed = true
        chapterTitle = owned.name
        sessionStatus = owned.status
        storyMemoryRaw = owned.story_memory
        contentMode = owned.content_mode === "mature" ? "mature" : "standard"
      } else {
        const [member] = await db
          .select({ id: players.id })
          .from(players)
          .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
          .limit(1)
        if (member) {
          allowed = true
          const [session] = await db
            .select({
              name: gameSessions.name,
              status: gameSessions.status,
              story_memory: gameSessions.story_memory,
              content_mode: gameSessions.content_mode,
            })
            .from(gameSessions)
            .where(eq(gameSessions.id, sessionId))
            .limit(1)
          chapterTitle = session?.name ?? null
          sessionStatus = session?.status ?? "playing"
          storyMemoryRaw = session?.story_memory ?? null
          contentMode = session?.content_mode === "mature" ? "mature" : "standard"
        }
      }

      if (allowed) {
        const [player] = await db
          .select({
            character_name: players.character_name,
            location: players.location,
            conditions: players.conditions,
          })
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
          if (
            trimmed &&
            quoteShareState({ contentMode: "standard", excerpt: trimmed }) === "public"
          ) {
            quote = trimmed
          }
        }

        if (player) {
          const [turnRow] = await db
            .select({ n: sql<number>`count(*)::int` })
            .from(gameEvents)
            .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "player_action")))
          const meta = characterMetaFromConditions(
            Array.isArray(player.conditions) ? player.conditions : [],
          )
          const memory = parseStoryMemory(storyMemoryRaw)
          const questTitle =
            memory != null
              ? (buildAdventureJournal(memory).quests.find((q) => q.status === "active")?.title ?? null)
              : null
          const openPromise = memory?.promises?.find((p) => p.status === "open")

          continueAdventure = buildContinueAdventureView({
            session: {
              id: sessionId,
              name: chapterTitle ?? "Adventure",
              status: sessionStatus,
            },
            characterName: player.character_name ?? "",
            location: player.location ?? "",
            portraitUrl: meta?.portraitUrl ?? null,
            portraitAssetKey: heroPortraitAssetKey(meta),
            questTitle,
            turnCount: turnRow?.n ?? 0,
            streak: count,
            returnLine: openPromise?.text ?? null,
            contentMode,
          })
        }
      }
    }

    if (count === 0 && !quote && !continueAdventure) return null

    return { streak: count, continuesToday, chapterTitle, quote, characterName, continueAdventure }
  } catch {
    return null
  }
}