import "server-only"

import { randomBytes } from "node:crypto"
import { and, desc, eq, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEngineOutputs, gameEvents, gameSessions, players } from "@/lib/db/schema"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { assertSessionAccess, SessionNotFoundError } from "@/lib/auth/assert-session-access"
import { logger } from "@/lib/logger"
import {
  buildShareMomentCopy,
  publicShareCopyIsSafe,
  type ShareMomentCopy,
} from "@/components/share/share-excerpt"
import { isShareId, isSessionUuid } from "@/components/share/share-ids"

export type PublicShareSnapshot = ShareMomentCopy & { id: string }

export type ShareStoreError =
  | "NOT_FOUND"
  | "NOT_NARRATION"
  | "MATURE"
  | "UNSAFE"
  | "UNAVAILABLE"
  | "INVALID"

function newShareId(): string {
  return `sm_${randomBytes(16).toString("hex")}`
}

function isMissingShareTable(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const code = "code" in err ? String((err as { code?: unknown }).code ?? "") : ""
  const message = err instanceof Error ? err.message : String(err)
  return code === "42P01" || /share_snapshots/i.test(message)
}

function asRows<T>(result: { rows?: T[] } | T[]): T[] {
  if (Array.isArray(result)) return result
  return Array.isArray(result.rows) ? result.rows : []
}

function rowToPublic(row: Record<string, unknown> | undefined): PublicShareSnapshot | null {
  if (!row) return null
  const id = typeof row.id === "string" ? row.id : ""
  if (!isShareId(id)) return null
  const copy: ShareMomentCopy = {
    sceneTitle: typeof row.scene_title === "string" ? row.scene_title : "",
    sceneLocation: typeof row.scene_location === "string" ? row.scene_location : "",
    narrationExcerpt: typeof row.narration_excerpt === "string" ? row.narration_excerpt : "",
    quotedLine: typeof row.quoted_line === "string" ? row.quoted_line : "",
    heroName: typeof row.hero_name === "string" ? row.hero_name : "",
  }
  if (!copy.sceneTitle || !copy.narrationExcerpt || !copy.quotedLine || !copy.heroName) return null
  if (!publicShareCopyIsSafe(copy)) return null
  return { id, ...copy }
}

/**
 * Public read: snapshot table only. Never loads session events, story memory,
 * or any other campaign row.
 */
export async function readPublicShareSnapshot(id: string): Promise<PublicShareSnapshot | null> {
  if (!isShareId(id)) return null
  try {
    const result = await db.execute(sql`
      SELECT id, scene_title, scene_location, narration_excerpt, quoted_line, hero_name
      FROM share_snapshots
      WHERE id = ${id} AND revoked_at IS NULL
      LIMIT 1
    `)
    return rowToPublic(asRows<Record<string, unknown>>(result)[0])
  } catch (err) {
    if (isMissingShareTable(err)) return null
    logger.error("share_snapshot_public_read_failed", { err: String(err) })
    return null
  }
}

async function turnLooksMature(sessionId: string, eventCreatedAt: Date, narration: string): Promise<boolean> {
  const outputs = await db
    .select({
      content_mode: gameEngineOutputs.content_mode,
      narration: gameEngineOutputs.narration,
      created_at: gameEngineOutputs.created_at,
    })
    .from(gameEngineOutputs)
    .where(eq(gameEngineOutputs.session_id, sessionId))
    .orderBy(desc(gameEngineOutputs.created_at))
    .limit(40)

  const eventMs = eventCreatedAt.getTime()
  const needle = narration.replace(/\s+/g, " ").trim().slice(0, 80)
  for (const output of outputs) {
    const outputMs = output.created_at instanceof Date ? output.created_at.getTime() : Date.parse(String(output.created_at))
    const near = Number.isFinite(outputMs) && Math.abs(outputMs - eventMs) <= 5 * 60 * 1000
    const textMatch = needle.length >= 24 && output.narration.replace(/\s+/g, " ").includes(needle)
    if ((near || textMatch) && output.content_mode === "mature") return true
  }
  return false
}

export async function readActiveShareForTurn(input: {
  sessionId: string
  turnId: string
  ownerUserId: string
}): Promise<{ id: string } | null> {
  if (!isSessionUuid(input.sessionId) || !isSessionUuid(input.turnId)) return null
  try {
    await assertSessionAccess(input.sessionId)
  } catch (err) {
    if (err instanceof SessionNotFoundError) return null
    throw err
  }
  try {
    const result = await db.execute(sql`
      SELECT id
      FROM share_snapshots
      WHERE session_id = ${input.sessionId}
        AND turn_id = ${input.turnId}
        AND owner_user_id = ${input.ownerUserId}
        AND revoked_at IS NULL
      LIMIT 1
    `)
    const id = asRows<{ id?: string }>(result)[0]?.id
    return isShareId(id) ? { id } : null
  } catch (err) {
    if (isMissingShareTable(err)) return null
    throw err
  }
}

export async function createShareSnapshot(input: {
  sessionId: string
  turnId: string
  ownerUserId: string
}): Promise<{ ok: true; id: string } | { ok: false; code: ShareStoreError }> {
  if (!isSessionUuid(input.sessionId) || !isSessionUuid(input.turnId)) {
    return { ok: false, code: "INVALID" }
  }

  try {
    const access = await assertSessionAccess(input.sessionId)
    if (access.userId !== input.ownerUserId) return { ok: false, code: "NOT_FOUND" }
    if (access.role !== "owner" && access.role !== "guest_owner") {
      return { ok: false, code: "NOT_FOUND" }
    }
  } catch (err) {
    if (err instanceof SessionNotFoundError) return { ok: false, code: "NOT_FOUND" }
    throw err
  }

  const existing = await readActiveShareForTurn(input)
  if (existing) return { ok: true, id: existing.id }

  const [session] = await db
    .select({
      id: gameSessions.id,
      name: gameSessions.name,
      content_mode: gameSessions.content_mode,
      story_memory: gameSessions.story_memory,
      owner_user_id: gameSessions.owner_user_id,
    })
    .from(gameSessions)
    .where(eq(gameSessions.id, input.sessionId))
    .limit(1)

  if (!session || session.owner_user_id !== input.ownerUserId) {
    return { ok: false, code: "NOT_FOUND" }
  }
  if (session.content_mode === "mature") {
    return { ok: false, code: "MATURE" }
  }

  const [event] = await db
    .select({
      id: gameEvents.id,
      event_type: gameEvents.event_type,
      message: gameEvents.message,
      player_id: gameEvents.player_id,
      created_at: gameEvents.created_at,
      session_id: gameEvents.session_id,
    })
    .from(gameEvents)
    .where(and(eq(gameEvents.id, input.turnId), eq(gameEvents.session_id, input.sessionId)))
    .limit(1)

  if (!event) return { ok: false, code: "NOT_FOUND" }
  if (event.event_type !== "narration") return { ok: false, code: "NOT_NARRATION" }

  if (await turnLooksMature(input.sessionId, event.created_at, event.message)) {
    return { ok: false, code: "MATURE" }
  }

  const memory = parseStoryMemory(session.story_memory)
  const sceneLocation =
    (typeof memory?.scene?.where === "string" && memory.scene.where.trim()) ||
    ""

  let heroName = ""
  let playerLocation = ""
  if (event.player_id) {
    const [hero] = await db
      .select({ character_name: players.character_name, location: players.location })
      .from(players)
      .where(and(eq(players.id, event.player_id), eq(players.session_id, input.sessionId)))
      .limit(1)
    heroName = hero?.character_name?.trim() ?? ""
    playerLocation = hero?.location?.trim() ?? ""
  }
  if (!heroName || !playerLocation) {
    const [ownerHero] = await db
      .select({ character_name: players.character_name, location: players.location })
      .from(players)
      .where(and(eq(players.session_id, input.sessionId), eq(players.user_id, input.ownerUserId)))
      .limit(1)
    if (!heroName) heroName = ownerHero?.character_name?.trim() ?? ""
    if (!playerLocation) playerLocation = ownerHero?.location?.trim() ?? ""
  }

  const copy = buildShareMomentCopy({
    narration: event.message,
    sceneTitle: session.name,
    sceneLocation: sceneLocation || playerLocation || "Eldoria",
    heroName,
  })
  if (!copy) return { ok: false, code: "UNSAFE" }

  const id = newShareId()
  try {
    await db.execute(sql`
      INSERT INTO share_snapshots (
        id, session_id, owner_user_id, turn_id,
        scene_title, scene_location, narration_excerpt, quoted_line, hero_name
      ) VALUES (
        ${id}, ${input.sessionId}, ${input.ownerUserId}, ${input.turnId},
        ${copy.sceneTitle}, ${copy.sceneLocation}, ${copy.narrationExcerpt},
        ${copy.quotedLine}, ${copy.heroName}
      )
    `)
    return { ok: true, id }
  } catch (err) {
    if (isMissingShareTable(err)) return { ok: false, code: "UNAVAILABLE" }
    const raced = await readActiveShareForTurn(input)
    if (raced) return { ok: true, id: raced.id }
    logger.error("share_snapshot_insert_failed", { err: String(err) })
    return { ok: false, code: "UNAVAILABLE" }
  }
}

export async function revokeShareSnapshot(input: {
  sessionId: string
  shareId: string
  ownerUserId: string
}): Promise<{ ok: true } | { ok: false; code: ShareStoreError }> {
  if (!isSessionUuid(input.sessionId) || !isShareId(input.shareId)) {
    return { ok: false, code: "INVALID" }
  }
  try {
    const access = await assertSessionAccess(input.sessionId)
    if (access.userId !== input.ownerUserId) return { ok: false, code: "NOT_FOUND" }
    if (access.role !== "owner" && access.role !== "guest_owner") {
      return { ok: false, code: "NOT_FOUND" }
    }
  } catch (err) {
    if (err instanceof SessionNotFoundError) return { ok: false, code: "NOT_FOUND" }
    throw err
  }
  try {
    const result = await db.execute(sql`
      UPDATE share_snapshots
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE id = ${input.shareId}
        AND session_id = ${input.sessionId}
        AND owner_user_id = ${input.ownerUserId}
        AND revoked_at IS NULL
      RETURNING id
    `)
    const id = asRows<{ id?: string }>(result)[0]?.id
    if (!isShareId(id)) return { ok: false, code: "NOT_FOUND" }
    return { ok: true }
  } catch (err) {
    if (isMissingShareTable(err)) return { ok: false, code: "UNAVAILABLE" }
    logger.error("share_snapshot_revoke_failed", { err: String(err) })
    return { ok: false, code: "UNAVAILABLE" }
  }
}
