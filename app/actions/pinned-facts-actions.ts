"use server"

import { randomUUID } from "crypto"
import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import {
  addPinnedFact,
  applyFreshPinnedFacts,
  removePinnedFact,
  type PinnedFact,
} from "@/lib/game/pinned-facts"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function addPinnedFactAction(
  sessionId: string,
  rawText: string,
): Promise<
  | { ok: true; pinnedFacts: PinnedFact[] }
  | {
      ok: false
      code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "FICTION_LIMIT" | "FULL" | "DUPLICATE" | "EMPTY" | "RATE"
    }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`pinned-facts:${userId}`, { limit: 20, windowSeconds: 60 })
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
    const added = addPinnedFact(memory.pinnedFacts ?? [], rawText, randomUUID())
    if (!added.ok) return { ok: false as const, code: added.code }
    const next = applyFreshPinnedFacts(memory, added.facts)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, pinnedFacts: added.facts }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}

export async function removePinnedFactAction(
  sessionId: string,
  factId: string,
): Promise<
  | { ok: true; pinnedFacts: PinnedFact[] }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }
> {
  if (!UUID_RE.test(sessionId) || !UUID_RE.test(factId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`pinned-facts:${userId}`, { limit: 20, windowSeconds: 60 })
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
    const current = memory.pinnedFacts ?? []
    if (!current.some((row) => row.id === factId)) {
      return { ok: true as const, pinnedFacts: current, wrote: false as const }
    }
    const pinnedFacts = removePinnedFact(current, factId)
    const next = applyFreshPinnedFacts(memory, pinnedFacts.length > 0 ? pinnedFacts : undefined)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, pinnedFacts, wrote: true as const }
  })

  if (result.ok && result.wrote) revalidatePath(`/game/${sessionId}`)
  if (!result.ok) return result
  return { ok: true, pinnedFacts: result.pinnedFacts }
}