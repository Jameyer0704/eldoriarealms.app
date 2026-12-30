import "server-only"

import { eq } from "drizzle-orm"
import type { db } from "@/lib/db/index"
import { gameEvents, players } from "@/lib/db/schema"
import { resolveProgression } from "@/lib/game/progression"

/** The caller holds a row lock on this player for the duration of the transaction. */
export async function saveProgression(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  player: typeof players.$inferSelect,
  change: { xp: number; damage?: number; gold?: number },
) {
  const next = resolveProgression(player, change)
  const fallen = next.hit_points === 0 && !player.is_dying && player.hit_points > 0
  const [updated] = await tx
    .update(players)
    .set({
      ...next,
      ...(change.gold ? { gold: player.gold + change.gold } : {}),
      ...(fallen ? { is_dying: true, death_save_successes: 0, death_save_failures: 0 } : {}),
      updated_at: new Date(),
    })
    .where(eq(players.id, player.id))
    .returning()

  const event = { session_id: player.session_id, player_id: player.id }
  if (next.level > player.level) {
    const gained = next.max_hit_points - player.max_hit_points
    await tx.insert(gameEvents).values({
      ...event,
      event_type: "level_up",
      message: `**${player.character_name} has reached Level ${next.level}!** (+${gained} HP)`,
    })
  }
  if (fallen) {
    await tx.insert(gameEvents).values({
      ...event,
      event_type: "system",
      message: `**${player.character_name} has fallen and is making death saving throws!**`,
    })
  }
  return updated
}
