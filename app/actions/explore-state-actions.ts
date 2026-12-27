"use server"

import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { assertSessionAccess } from "@/lib/auth/assert-session-access"
import { recordBossVictoryFlags, writeCombatToMemory } from "@/lib/game/explore/combat-memory"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export async function patchExploreState(
  sessionId: string,
  patch: Partial<ExplorePersistedState>,
): Promise<ExplorePersistedState> {
  await assertSessionAccess(sessionId)
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")

  const raw = (session.story_memory ?? {}) as Record<string, unknown>
  const merged = mergeExploreIntoStoryMemory(raw, patch)
  await db
    .update(gameSessions)
    .set({ story_memory: merged, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))

  revalidatePath(`/game/${sessionId}`)
  return parseExploreState(merged.explore)
}

export async function patchExploreCombat(
  sessionId: string,
  combat: ExploreCombatPhase | null,
): Promise<void> {
  await assertSessionAccess(sessionId)
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")

  const raw = { ...((session.story_memory ?? {}) as Record<string, unknown>) }
  recordBossVictoryFlags(raw, combat)
  writeCombatToMemory(raw, combat?.status === "active" ? combat : null)
  await db
    .update(gameSessions)
    .set({ story_memory: raw, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))

  revalidatePath(`/game/${sessionId}`)
}
