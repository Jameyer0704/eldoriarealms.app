import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { buildAccountExport } from "@/lib/account/export-data"
import { db } from "@/lib/db/index"
import { gameSessions, packPurchases, players, subscription, user } from "@/lib/db/schema"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { postgresErrorCode } from "@/lib/security/postgres-error"

export const dynamic = "force-dynamic"

async function loadExportProfile(userId: string) {
  try {
    const [profile] = await db.select().from(user).where(eq(user.id, userId))
    return profile
  } catch (err) {
    if (postgresErrorCode(err) !== "42703") throw err
    const [profile] = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        dateOfBirth: user.dateOfBirth,
        turnCredits: user.turnCredits,
        stripeCustomerId: user.stripeCustomerId,
      })
      .from(user)
      .where(eq(user.id, userId))
    return profile
  }
}

export async function GET() {
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 })
  }

  const userId = session.user.id
  const rate = await checkRateLimit(`account-export:${userId}`, { limit: 5, windowSeconds: 3600 })
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many exports. Try again later." }, { status: 429 })
  }

  try {
    const [profile, characters, sessions, subscriptions, packs] = await Promise.all([
      loadExportProfile(userId),
      db.select().from(players).where(eq(players.user_id, userId)),
      db.select().from(gameSessions).where(eq(gameSessions.owner_user_id, userId)),
      db.select().from(subscription).where(eq(subscription.referenceId, userId)),
      db.select().from(packPurchases).where(eq(packPurchases.userId, userId)),
    ])

    if (!profile) {
      return NextResponse.json({ error: "Could not export data." }, { status: 500 })
    }

    const payload = buildAccountExport({
      exportedAt: new Date().toISOString(),
      profile: profile as unknown as Record<string, unknown>,
      characters: characters as unknown as Array<Record<string, unknown>>,
      sessions: sessions as unknown as Array<Record<string, unknown>>,
      subscriptions: subscriptions as unknown as Array<Record<string, unknown>>,
      packPurchases: packs as unknown as Array<Record<string, unknown>>,
    })

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": 'attachment; filename="eldoria-data.json"',
      },
    })
  } catch {
    return NextResponse.json({ error: "Could not export data." }, { status: 500 })
  }
}