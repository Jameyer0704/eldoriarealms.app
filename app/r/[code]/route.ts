import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth-server"
import { db } from "@/lib/db/index"
import { affiliateClicks, affiliates } from "@/lib/db/schema"
import { isAffiliateCode, sanitizeCampaign } from "@/lib/affiliates/code"
import {
  AFFILIATE_COOKIE_NAME,
  buildNewAttributionCookie,
  decideCookieWrite,
} from "@/lib/affiliates/cookie"
import { hashAffiliateSignal } from "@/lib/affiliates/hash"
import { upsertKnownDeviceForAffiliate } from "@/lib/affiliates/attribution"
import { affiliatePepper } from "@/lib/affiliates/pepper"
import { ATTRIBUTION_WINDOW_SECONDS, CLICK_RATE_LIMIT_PER_MINUTE } from "@/lib/affiliates/constants"
import { checkRateLimit, clientIp } from "@/lib/security/rate-limit"

export const dynamic = "force-dynamic"

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await ctx.params
  const code = rawCode.toLowerCase()
  const redirectHome = () => NextResponse.redirect(new URL("/", req.url), 302)

  if (!isAffiliateCode(code)) return redirectHome()

  const [affiliate] = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.code, code))
    .limit(1)

  if (!affiliate || affiliate.status !== "active") return redirectHome()

  const url = new URL(req.url)
  const campaign =
    sanitizeCampaign(url.searchParams.get("c")) ??
    sanitizeCampaign(url.searchParams.get("utm_campaign"))

  const ip = clientIp(req)
  const ua = req.headers.get("user-agent") ?? ""
  const pepper = affiliatePepper()
  const ipHash = hashAffiliateSignal("ip", ip, pepper)
  const uaHash = hashAffiliateSignal("ua", ua, pepper)

  const limit = await checkRateLimit(`affiliate-click:${ipHash}`, {
    limit: CLICK_RATE_LIMIT_PER_MINUTE,
    windowSeconds: 60,
  })
  if (!limit.allowed) return redirectHome()

  const clickId = crypto.randomUUID()
  await db.insert(affiliateClicks).values({
    id: clickId,
    affiliateId: affiliate.id,
    code,
    campaign,
    landingPath: "/",
    ipHash,
    uaHash,
  })

  const session = await auth.api.getSession({ headers: req.headers })
  if (session?.user?.id === affiliate.userId) {
    await upsertKnownDeviceForAffiliate({ affiliateId: affiliate.id, ip, userAgent: ua })
  }

  const res = redirectHome()
  const existing = req.headers.get("cookie")?.match(new RegExp(`${AFFILIATE_COOKIE_NAME}=([^;]+)`))?.[1]
  const nowSec = Math.floor(Date.now() / 1000)
  const decision = decideCookieWrite({ existingToken: existing, pepper, now: nowSec, incomingCode: code })
  if (decision.set) {
    const token = buildNewAttributionCookie({ code, campaign, clickId, nowSec }, pepper)
    res.cookies.set(AFFILIATE_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ATTRIBUTION_WINDOW_SECONDS,
    })
  }

  return res
}