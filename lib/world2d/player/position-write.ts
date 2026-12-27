import { sql, type SQL } from "drizzle-orm"
import { gameSessions } from "@/lib/db/schema"
import type { World2dPersistedPosition } from "@/lib/world2d/types"

/** Field-scoped jsonb_set so a position write cannot rewrite combat/quest keys. */
export function world2dPositionStoryMemorySql(pos: World2dPersistedPosition): SQL {
  const payload = JSON.stringify(pos)
  return sql`jsonb_set(
    CASE
      WHEN jsonb_typeof(COALESCE(${gameSessions.story_memory}, '{}'::jsonb)->'explore') = 'object'
      THEN COALESCE(${gameSessions.story_memory}, '{}'::jsonb)
      ELSE jsonb_set(COALESCE(${gameSessions.story_memory}, '{}'::jsonb), '{explore}', '{}'::jsonb, true)
    END,
    '{explore,world2d}',
    ${payload}::jsonb,
    true
  )`
}

export const WORLD2D_POSITION_UPDATE_SQL = `jsonb_set(
    CASE
      WHEN jsonb_typeof(COALESCE(story_memory, '{}'::jsonb)->'explore') = 'object'
      THEN COALESCE(story_memory, '{}'::jsonb)
      ELSE jsonb_set(COALESCE(story_memory, '{}'::jsonb), '{explore}', '{}'::jsonb, true)
    END,
    '{explore,world2d}',
    $1::jsonb,
    true
  )`
