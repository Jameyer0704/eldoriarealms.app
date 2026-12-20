"use server"

import { eq } from "drizzle-orm"
import { requirePlayUser } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { World2dPersistedPosition } from "@/lib/world2d/types"

/**
 * Persist 2D feet position without revalidatePath.
 * The play route must not rebuild spawn while the Phaser loop is running.
 */
export async function persistWorld2dPosition(
  sessionId: string,
  pos: World2dPersistedPosition,
): Promise<ExplorePersistedState> {
  await requirePlayUser()
  if (pos.regionId !== "harbor_estuary" && pos.regionId !== "rivervale") {
    throw new Error("WORLD2D_REGION_INVALID")
  }
  if (!Number.isFinite(pos.tileX) || !Number.isFinite(pos.tileY)) {
    throw new Error("WORLD2D_POSITION_INVALID")
  }

  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")

  const raw = (session.story_memory ?? {}) as Record<string, unknown>
  const merged = mergeExploreIntoStoryMemory(raw, { world2d: pos })
  await db
    .update(gameSessions)
    .set({ story_memory: merged, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))

  return parseExploreState(merged.explore)
}
