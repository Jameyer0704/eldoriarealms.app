import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { polishNarrationProse } from "@/lib/game/narration/repair"

/** One round trip for the opening path: narration presence, seats, and save memory. */
export async function loadOpeningSnapshot(sessionId: string) {
  const [narrationRows, sessionPlayers, sessionRows] = await Promise.all([
    db
      .select({ id: gameEvents.id, message: gameEvents.message })
      .from(gameEvents)
      .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "narration")))
      .limit(1),
    db.select().from(players).where(eq(players.session_id, sessionId)),
    db
      .select({
        story_memory: gameSessions.story_memory,
        content_mode: gameSessions.content_mode,
        owner_user_id: gameSessions.owner_user_id,
        max_players: gameSessions.max_players,
      })
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .limit(1),
  ])
  return {
    existingNarration: narrationRows[0],
    sessionPlayers,
    session: sessionRows[0],
  }
}

/** Stream the first sentence immediately, then the rest, so the opening has a fast first token. */
export function emitOpeningProse(
  message: string,
  onDelta?: (text: string) => void,
): void {
  const text = polishNarrationProse(message)
  if (!text || !onDelta) return
  const first = text.match(/^[\s\S]*?[.!?…](?:["'”)\]]+)?(?:\s+|$)/)?.[0] ?? text
  onDelta(first)
  const rest = text.slice(first.length)
  if (rest) onDelta(rest)
}
