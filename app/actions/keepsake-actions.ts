"use server"

import { db } from "@/lib/db/index"
import { players, playerKeepsakes } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and, desc } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { mediaAllowance } from "@/lib/billing/media-quota"

export interface KeepsakeRow {
  id: string
  title: string
  caption: string | null
  scene_key: string | null
  image_url: string
  created_at: string
}

async function ownedPlayer(session_id: string) {
  const userId = await getUserId()
  const [player] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, session_id), eq(players.user_id, userId)))
  if (!player) throw new Error("Player not found")
  return player
}

export async function listKeepsakes(session_id: string): Promise<KeepsakeRow[]> {
  const player = await ownedPlayer(session_id)
  const rows = await db
    .select()
    .from(playerKeepsakes)
    .where(eq(playerKeepsakes.player_id, player.id))
    .orderBy(desc(playerKeepsakes.created_at))
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    caption: r.caption,
    scene_key: r.scene_key,
    image_url: r.image_url,
    created_at: r.created_at.toISOString(),
  }))
}

export async function captureKeepsake(
  session_id: string,
  input: { title: string; caption?: string; sceneKey?: string; imageUrl: string },
): Promise<{ ok: true } | { ok: false; code: "QUOTA" | "ERROR"; message: string }> {
  const userId = await getUserId()
  const allowance = await mediaAllowance(userId, "image")
  if (!allowance.allowed) {
    return {
      ok: false,
      code: "QUOTA",
      message: `You've used ${allowance.used}/${allowance.limit} scene captures this ${allowance.tier === "free" ? "day" : "month"}.`,
    }
  }
  try {
    const player = await ownedPlayer(session_id)
    await db.insert(playerKeepsakes).values({
      id: crypto.randomUUID(),
      session_id,
      player_id: player.id,
      title: input.title.slice(0, 120),
      caption: input.caption?.slice(0, 500) ?? null,
      scene_key: input.sceneKey ?? null,
      image_url: input.imageUrl,
    })
    revalidatePath(`/game/${session_id}`, "page")
    return { ok: true }
  } catch (err) {
    return { ok: false, code: "ERROR", message: err instanceof Error ? err.message : "Could not save keepsake" }
  }
}