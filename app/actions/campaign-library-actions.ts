"use server"

import { and, eq, inArray, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { getMyGameSessions } from "@/app/actions/game-actions"
import { heroPortraitAssetKey } from "@/lib/game/hero-portrait-key"
import { getUserId } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import {
  type CampaignLibraryCard,
  clearArchivedAt,
  parseArchivedAt,
  sanitizeCampaignTitle,
  stampArchivedAt,
  toCampaignCard,
} from "@/lib/game/campaign-library"
import { parseCustomWorld } from "@/lib/game/custom-world"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { sanitizeStarterScenarioId, starterScenarioById } from "@/lib/game/starter-scenarios"
import { checkRateLimit } from "@/lib/security/rate-limit"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function listCampaignLibrary(): Promise<CampaignLibraryCard[]> {
  const userId = await getUserId()
  const sessions = await getMyGameSessions()
  if (sessions.length === 0) return []

  const ids = sessions.map((s) => s.id)
  const seatRows = await db
    .select({
      session_id: players.session_id,
      character_name: players.character_name,
      location: players.location,
      conditions: players.conditions,
    })
    .from(players)
    .where(and(eq(players.user_id, userId), inArray(players.session_id, ids)))

  const turnRows = await db
    .select({
      session_id: gameEvents.session_id,
      n: sql<number>`count(*)::int`,
      last: sql<Date | string | null>`max(${gameEvents.created_at})`,
    })
    .from(gameEvents)
    .where(and(inArray(gameEvents.session_id, ids), eq(gameEvents.event_type, "player_action")))
    .groupBy(gameEvents.session_id)

  const nowMs = Date.now()
  return sessions.map((session) => {
    const seat = seatRows.find((row) => row.session_id === session.id)
    const turns = turnRows.find((row) => row.session_id === session.id)
    const meta = seat
      ? characterMetaFromConditions(Array.isArray(seat.conditions) ? seat.conditions : [])
      : null
    const memory = session.story_memory
    const scenario = starterScenarioById(
      sanitizeStarterScenarioId(
        memory && typeof memory === "object"
          ? (memory as { starterScenarioId?: unknown }).starterScenarioId
          : undefined,
      ),
    )
    const custom = parseCustomWorld(
      memory && typeof memory === "object" ? (memory as { customWorld?: unknown }).customWorld : undefined,
    )
    const scenarioLabel = scenario?.title ?? custom?.settingLabel ?? null
    return toCampaignCard({
      sessionId: session.id,
      name: session.name,
      status: session.status,
      ownerUserId: session.owner_user_id,
      viewerUserId: userId,
      memory,
      characterName: seat?.character_name ?? null,
      location: seat?.location ?? null,
      portraitUrl: meta?.portraitUrl ?? null,
      portraitAssetKey: meta ? heroPortraitAssetKey(meta) : null,
      traveler: meta?.harborLook
        ? { look: meta.harborLook, ancestry: meta.appearance?.lineage }
        : undefined,
      scenarioLabel,
      turnCount: turns?.n ?? 0,
      lastPlayedAt: turns?.last ?? null,
      maxPlayers: session.max_players,
      createdAt: session.created_at,
      nowMs,
    })
  })
}

export async function renameCampaign(
  sessionId: string,
  newTitle: string,
): Promise<
  { ok: true; name: string } | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "INVALID" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`campaign-lib:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  const name = sanitizeCampaignTitle(newTitle)
  if (!name) return { ok: false, code: "INVALID" }

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "FORBIDDEN" as const }

    await tx
      .update(gameSessions)
      .set({ name, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))

    revalidatePath("/")
    return { ok: true as const, name }
  })
}

export async function archiveCampaign(
  sessionId: string,
): Promise<
  { ok: true; archivedAt: string } | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "INVALID" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`campaign-lib:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "FORBIDDEN" as const }

    const existing = parseArchivedAt(
      session.story_memory && typeof session.story_memory === "object"
        ? (session.story_memory as { archivedAt?: unknown }).archivedAt
        : undefined,
    )
    if (existing) {
      revalidatePath("/")
      return { ok: true as const, archivedAt: existing }
    }

    const iso = new Date().toISOString()
    let story_memory: Record<string, unknown>
    if (session.story_memory && typeof session.story_memory === "object" && !Array.isArray(session.story_memory)) {
      const stamped = stampArchivedAt(session.story_memory, iso)
      if (!stamped) return { ok: false as const, code: "INVALID" as const }
      story_memory = stamped
    } else if (session.story_memory == null) {
      story_memory = {
        ...(createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }) as unknown as Record<
          string,
          unknown
        >),
        archivedAt: iso,
      }
    } else {
      return { ok: false as const, code: "INVALID" as const }
    }

    await tx
      .update(gameSessions)
      .set({ story_memory, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))

    revalidatePath("/")
    return { ok: true as const, archivedAt: iso }
  })
}

export async function restoreCampaign(
  sessionId: string,
): Promise<{ ok: true } | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "INVALID" | "RATE" }> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`campaign-lib:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "FORBIDDEN" as const }

    if (!session.story_memory || typeof session.story_memory !== "object" || Array.isArray(session.story_memory)) {
      revalidatePath("/")
      return { ok: true as const }
    }

    const hadArchive = parseArchivedAt((session.story_memory as { archivedAt?: unknown }).archivedAt)
    if (!hadArchive) {
      revalidatePath("/")
      return { ok: true as const }
    }

    const cleared = clearArchivedAt(session.story_memory)
    if (!cleared) return { ok: false as const, code: "INVALID" as const }

    await tx
      .update(gameSessions)
      .set({ story_memory: cleared, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))

    revalidatePath("/")
    return { ok: true as const }
  })
}
