"use server"

import { randomInt } from "node:crypto"
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requireSignedInAccount } from "@/lib/auth"
import { db } from "@/lib/db"
import { gameSessions, players } from "@/lib/db/schema"
import { moveTide, readTide, tideView, lastTideStep } from "@/lib/game/tideglass"
import { checkRateLimit } from "@/lib/security/rate-limit"

const inputSchema = z
  .object({
    sessionId: z.string().uuid(),
    step: z.number().int().min(0).max(lastTideStep),
    action: z.string().max(12),
  })
  .strict()

export async function chooseTide(input: z.infer<typeof inputSchema>) {
  const { id: userId } = await requireSignedInAccount()
  const { sessionId, step, action } = inputSchema.parse(input)
  const rate = await checkRateLimit(`tideglass:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) throw new Error("RATE")

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.owner_user_id, userId)))
      .for("update")
    const raw = session?.story_memory
    const current = readTide(raw?.tideglass)
    if (
      !session ||
      session.max_players !== 1 ||
      session.status !== "playing" ||
      raw?.archivedAt ||
      raw?.starterScenarioId !== "sunken-court" ||
      !current
    )
      throw new Error("UNAVAILABLE")
    const [hero] = await tx
      .select()
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    if (!hero?.character_name) throw new Error("HERO_REQUIRED")
    // A retry following a lost acknowledgement must never roll a second die.
    if (step !== current.moves.length) return { stale: true, save: current }
    const save = moveTide(current, action, () => randomInt(1, 21))
    if (!save) throw new Error("INVALID_CHOICE")
    const now = new Date()
    await tx
      .update(gameSessions)
      .set({ story_memory: { ...raw, tideglass: save }, updated_at: now })
      .where(eq(gameSessions.id, sessionId))
    await tx
      .update(players)
      .set({ location: tideView(save).place, updated_at: now })
      .where(eq(players.id, hero.id))
    return { stale: false, save }
  })
  revalidatePath("/")
  return result
}
