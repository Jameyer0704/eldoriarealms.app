import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth-server"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { affiliatePepper } from "@/lib/affiliates/pepper"
import { hashAffiliateSignal } from "@/lib/affiliates/hash"
import { checkRateLimit, clientIp } from "@/lib/security/rate-limit"
import { PLAYER_INVITE_COOKIE, PLAYER_INVITE_MAX_AGE_SECONDS } from "@/lib/growth/player-referral-math"
import { verifyPlayerInviteCode } from "@/lib/growth/player-referral-crypto"

export const dynamic = "force-dynamic"

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params
  const redirectHome = () => NextResponse.redirect(new URL("/", req.url), 302)

  const pepper = affiliatePepper()
  const referrerId = verifyPlayerInviteCode(code, pepper)
  if (!referrerId) return redirectHome()

  const ipHash = hashAffiliateSignal("ip", clientIp(req), pepper)
  const limit = await checkRateLimit(`player-invite:${ipHash}`, { limit: 30, windowSeconds: 60 })
  if (!limit.allowed) return redirectHome()

  const [referrer] = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.id, referrerId))
    .limit(1)
  if (!referrer?.email) return redirectHome()

  const session = await auth.api.getSession({ headers: req.headers })
  if (session?.user?.id === referrerId) return redirectHome()

  const res = redirectHome()
  res.cookies.set(PLAYER_INVITE_COOKIE, code, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PLAYER_INVITE_MAX_AGE_SECONDS,
  })
  return res
}