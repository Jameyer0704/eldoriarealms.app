"use server"

import { and, eq, gte, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { aiAuditLog, gameEvents, gameSessions, players } from "@/lib/db/schema"
import { getAuthSession, getUserId } from "@/lib/auth"
import { consecutiveUtcStreak, utcDayKey } from "@/lib/game/play-streak"
import {
  evaluateMilestones,
  milestoneInputFromCampaigns,
  type MilestoneStatus,
} from "@/lib/game/milestones"
import { parseStoryMemory } from "@/lib/game/story-memory"

const EMPTY_INPUT = {
  turnCount: 0,
  natural20: false,
  bookmarkCount: 0,
  locationCount: 0,
  companionBond: false,
  streakDays: 0,
}

async function streakDaysForUser(userId: string): Promise<number> {
  const since = new Date(Date.now() - 400 * 86_400_000)
  const turnRows = await db
    .select({ created_at: aiAuditLog.created_at })
    .from(aiAuditLog)
    .where(and(eq(aiAuditLog.user_id, userId), eq(aiAuditLog.kind, "turn"), gte(aiAuditLog.created_at, since)))
  return consecutiveUtcStreak(turnRows.map((row) => utcDayKey(row.created_at)), new Date()).count
}

export async function readPlayStreakDays(): Promise<number> {
  try {
    const userId = await getUserId()
    return await streakDaysForUser(userId)
  } catch {
    return 0
  }
}

export async function loadAccountMilestones(): Promise<MilestoneStatus[]> {
  try {
    const session = await getAuthSession()
    const userId = session?.user?.id
    if (!userId) return evaluateMilestones(EMPTY_INPUT)

    const streakDays = await streakDaysForUser(userId)

    const owned = await db
      .select({ id: gameSessions.id, story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.owner_user_id, userId))

    const seated = await db
      .select({ session_id: players.session_id })
      .from(players)
      .where(eq(players.user_id, userId))

    const sessionIds = [...new Set([...owned.map((r) => r.id), ...seated.map((r) => r.session_id)])]
    if (sessionIds.length === 0) {
      return evaluateMilestones({ ...EMPTY_INPUT, streakDays })
    }

    const memoryBySession = new Map<string, ReturnType<typeof parseStoryMemory>>()
    for (const row of owned) {
      memoryBySession.set(row.id, parseStoryMemory(row.story_memory))
    }
    if (memoryBySession.size < sessionIds.length) {
      const missing = sessionIds.filter((id) => !memoryBySession.has(id))
      if (missing.length > 0) {
        const extra = await db
          .select({ id: gameSessions.id, story_memory: gameSessions.story_memory })
          .from(gameSessions)
          .where(inArray(gameSessions.id, missing))
        for (const row of extra) {
          memoryBySession.set(row.id, parseStoryMemory(row.story_memory))
        }
      }
    }

    const turnCounts = await db
      .select({
        session_id: gameEvents.session_id,
        n: sql<number>`count(*)::int`,
      })
      .from(gameEvents)
      .where(
        and(inArray(gameEvents.session_id, sessionIds), eq(gameEvents.event_type, "player_action")),
      )
      .groupBy(gameEvents.session_id)

    const turnBySession = new Map(turnCounts.map((r) => [r.session_id, r.n ?? 0]))

    const diceRows = await db
      .select({ session_id: gameEvents.session_id, dice_data: gameEvents.dice_data })
      .from(gameEvents)
      .where(and(inArray(gameEvents.session_id, sessionIds), eq(gameEvents.event_type, "dice_roll")))

    const diceBySession = new Map<string, unknown[]>()
    for (const row of diceRows) {
      const list = diceBySession.get(row.session_id) ?? []
      list.push(row.dice_data)
      diceBySession.set(row.session_id, list)
    }

    const sessions = sessionIds.map((id) => ({
      memory: memoryBySession.get(id) ?? null,
      playerActionCount: turnBySession.get(id) ?? 0,
      dice: diceBySession.get(id) ?? [],
    }))

    const input = milestoneInputFromCampaigns({ sessions, streakDays })
    return evaluateMilestones(input)
  } catch {
    return evaluateMilestones(EMPTY_INPUT)
  }
}