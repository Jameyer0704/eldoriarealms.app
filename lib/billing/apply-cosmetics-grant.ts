import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import {
  encodeBillingEntitlementsOnConditions,
  mergeOwnedCosmetics,
  parseBillingEntitlementsFromConditions,
  type KeepsakePackId,
} from "@/lib/billing/cosmetics"

/** Grant cosmetic packs on every player row for this account (jsonb conditions). */
type DbConn = Pick<typeof db, "select" | "update">

export async function applyCosmeticsGrantToUser(
  userId: string,
  granted: KeepsakePackId[],
  conn: DbConn = db,
): Promise<void> {
  if (granted.length === 0) return
  const rows = await conn
    .select({ id: players.id, conditions: players.conditions })
    .from(players)
    .where(eq(players.user_id, userId))

  for (const row of rows) {
    const current = parseBillingEntitlementsFromConditions(
      Array.isArray(row.conditions) ? row.conditions : [],
    )
    const ownedCosmetics = mergeOwnedCosmetics(current.ownedCosmetics, granted)
    const conditions = encodeBillingEntitlementsOnConditions(
      Array.isArray(row.conditions) ? row.conditions : [],
      { ownedCosmetics },
    )
    await conn.update(players).set({ conditions, updated_at: new Date() }).where(eq(players.id, row.id))
  }
}