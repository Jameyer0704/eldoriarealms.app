import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth-server"
import { db } from "@/lib/db/index"
import { affiliateCampaignClicks, affiliateClicks, affiliates } from "@/lib/db/schema"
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
import { resolveReferralCode } from "@/lib/affiliates/director-links"

export const dynamic = "force-dynamic"

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await ctx.params
  const code = rawCode.toLowerCase()
  const redirectHome = () => NextResponse.redirect(new URL("/", req.url), 302)

  if (!isAffiliateCode(code)) return redirectHome()

  const url = new URL(req.url)
  const campaignFromQuery =
    sanitizeCampaign(url.searchParams.get("c")) ??
    sanitizeCampaign(url.searchParams.get("utm_campaign"))

  const [directAffiliate] = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.code, code))
    .limit(1)

  let affiliateId: string
  let cookieCode = code
  let campaign: string | null = campaignFromQuery
  let campaignLinkId: string | null = null
  const landingPath = "/"

  if (directAffiliate?.status === "active") {
    affiliateId = directAffiliate.id
  } else {
    const resolved = await resolveReferralCode(code)
    if (!resolved || resolved.kind !== "campaign") return redirectHome()
    affiliateId = resolved.affiliateId
    cookieCode = resolved.code
    campaign = resolved.campaign ?? campaignFromQuery
    campaignLinkId = resolved.linkId
  }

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
    affiliateId,
    code: cookieCode,
    campaign,
    landingPath,
    ipHash,
    uaHash,
  })

  if (campaignLinkId) {
    await db.insert(affiliateCampaignClicks).values({
      id: crypto.randomUUID(),
      linkId: campaignLinkId,
      affiliateId,
      code: cookieCode,
      campaign,
      landingPath,
      ipHash,
      uaHash,
    })
  }

  const affiliateRow =
    directAffiliate?.status === "active"
      ? directAffiliate
      : (await db.select().from(affiliates).where(eq(affiliates.id, affiliateId)).limit(1))[0]

  const session = await auth.api.getSession({ headers: req.headers })
  if (session?.user?.id && affiliateRow && session.user.id === affiliateRow.userId) {
    await upsertKnownDeviceForAffiliate({ affiliateId, ip, userAgent: ua })
  }

  const res = redirectHome()
  const existing = req.headers.get("cookie")?.match(new RegExp(`${AFFILIATE_COOKIE_NAME}=([^;]+)`))?.[1]
  const nowSec = Math.floor(Date.now() / 1000)
  const decision = decideCookieWrite({ existingToken: existing, pepper, now: nowSec, incomingCode: cookieCode })
  if (decision.set) {
    const token = buildNewAttributionCookie({ code: cookieCode, campaign, clickId, nowSec }, pepper)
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