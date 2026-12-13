"use server"

import { db } from "@/lib/db/index"
import { players, playerKeepsakes } from "@/lib/db/schema"
import { getAuthSession, getUserId } from "@/lib/auth"
import { eq, and, desc, asc, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { getAffiliateByUserId } from "@/lib/affiliates/queries"
import { siteOrigin } from "@/lib/affiliates/origin"
import { keepsakeShareUrl, type KeepsakeShareTarget } from "@/lib/game/keepsake-card"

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

export async function getKeepsakeShareTarget(): Promise<KeepsakeShareTarget> {
  const session = await getAuthSession()
  const userId = session?.user?.id ?? null
  const origin = await siteOrigin()
  if (!userId) {
    return keepsakeShareUrl({ origin, affiliateCode: null, affiliateStatus: null })
  }
  const row = await getAffiliateByUserId(userId)
  return keepsakeShareUrl({
    origin,
    affiliateCode: row?.code ?? null,
    affiliateStatus: row?.status ?? null,
  })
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

const MAX_KEEPSAKES_PER_PLAYER = 30
const MAX_IMAGE_URL_LEN = 500

export async function captureKeepsake(
  session_id: string,
  input: { title: string; caption?: string; sceneKey?: string; imageUrl: string },
): Promise<{ ok: true } | { ok: false; code: "ERROR"; message: string }> {
  if (
    input.imageUrl.length > MAX_IMAGE_URL_LEN ||
    /\s/.test(input.imageUrl) ||
    input.imageUrl.includes("data:")
  ) {
    return { ok: false, code: "ERROR", message: "Could not save keepsake" }
  }
  try {
    const player = await ownedPlayer(session_id)
    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(playerKeepsakes)
      .where(eq(playerKeepsakes.player_id, player.id))
    const count = countRow?.count ?? 0
    if (count >= MAX_KEEPSAKES_PER_PLAYER) {
      const [oldest] = await db
        .select({ id: playerKeepsakes.id })
        .from(playerKeepsakes)
        .where(eq(playerKeepsakes.player_id, player.id))
        .orderBy(asc(playerKeepsakes.created_at))
        .limit(1)
      if (oldest) {
        await db.delete(playerKeepsakes).where(eq(playerKeepsakes.id, oldest.id))
      }
    }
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