"use server"

import { and, eq } from "drizzle-orm"
import { requirePlayUser } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import {
  canPersistWorld2dPosition,
  normalizeWorld2dSavePosition,
} from "@/lib/world2d/position"
import { world2dPositionStoryMemorySql } from "@/lib/world2d/player/position-write"
import type { World2dPersistedPosition } from "@/lib/world2d/types"

/**
 * Persist 2D feet position without revalidatePath.
 * The play route must not rebuild spawn while the Phaser loop is running.
 */
export async function persistWorld2dPosition(
  sessionId: string,
  pos: World2dPersistedPosition,
): Promise<ExplorePersistedState> {
  const { id: userId } = await requirePlayUser()
  const safePos = normalizeWorld2dSavePosition(pos)

  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) throw new Error("SESSION_NOT_FOUND")

  const [playerRow] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .limit(1)

  if (
    !canPersistWorld2dPosition({
      userId,
      ownerUserId: session.owner_user_id,
      isSessionPlayer: playerRow != null,
    })
  ) {
    throw new Error("WORLD2D_POSITION_FORBIDDEN")
  }

  await db
    .update(gameSessions)
    .set({
      story_memory: world2dPositionStoryMemorySql(safePos),
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, sessionId))

  const [updated] = await db
    .select({ story_memory: gameSessions.story_memory })
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1)

  return parseExploreState((updated?.story_memory as Record<string, unknown> | null)?.explore)
}
