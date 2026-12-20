import "server-only"
import { cookies } from "next/headers"
import { and, count, eq, gte, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliateCampaignLinks,
  affiliateClicks,
  affiliateKnownDevices,
  affiliateReferrals,
  affiliates,
  session,
  user,
} from "@/lib/db/schema"
import { AFFILIATE_COOKIE_NAME, verifyAttributionCookie } from "@/lib/affiliates/cookie"
import { attributionExpiresAt, evaluateReferralFraud } from "@/lib/affiliates/commission-engine"
import { deviceHashFromIpUa, hashAffiliateSignal } from "@/lib/affiliates/hash"
import { affiliatePepper } from "@/lib/affiliates/pepper"

function usableAttributionIp(ip: string | null | undefined): string | null {
  if (!ip) return null
  const v = ip.trim()
  if (!v || v.toLowerCase() === "unknown") return null
  return v
}

async function clearAttributionCookie() {
  const store = await cookies()
  store.set(AFFILIATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  })
}

export async function attributeNewUser(input: {
  userId: string
  email: string
  ip: string
  userAgent: string
  now: Date
}): Promise<{ attributed: boolean }> {
  const pepper = affiliatePepper()
  const store = await cookies()
  const token = store.get(AFFILIATE_COOKIE_NAME)?.value
  const nowSec = Math.floor(input.now.getTime() / 1000)
  if (!token) return { attributed: false }

  const payload = verifyAttributionCookie(token, pepper, nowSec)
  if (!payload) return { attributed: false }

  const codeLower = payload.code.toLowerCase()
  let [affiliate] = await db
    .select()
    .from(affiliates)
    .where(and(eq(affiliates.code, codeLower), eq(affiliates.status, "active")))
    .limit(1)

  if (!affiliate) {
    const [campaignLink] = await db
      .select()
      .from(affiliateCampaignLinks)
      .where(and(eq(affiliateCampaignLinks.code, codeLower), eq(affiliateCampaignLinks.status, "active")))
      .limit(1)
    if (!campaignLink) {
      await clearAttributionCookie()
      return { attributed: false }
    }
    ;[affiliate] = await db
      .select()
      .from(affiliates)
      .where(and(eq(affiliates.id, campaignLink.affiliateId), eq(affiliates.status, "active")))
      .limit(1)
    if (!affiliate) {
      await clearAttributionCookie()
      return { attributed: false }
    }
  }

  const [affiliateUser] = await db.select({ email: user.email }).from(user).where(eq(user.id, affiliate.userId))

  const devices = await db
    .select({
      ipHash: affiliateKnownDevices.ipHash,
      deviceHash: affiliateKnownDevices.deviceHash,
    })
    .from(affiliateKnownDevices)
    .where(eq(affiliateKnownDevices.affiliateId, affiliate.id))

  const sessions = await db
    .select({ ip: session.ipAddress, ua: session.userAgent })
    .from(session)
    .where(eq(session.userId, affiliate.userId))

  const affiliateIpHashes = new Set(devices.map((d) => d.ipHash))
  const affiliateDeviceHashes = new Set(devices.map((d) => d.deviceHash))
  for (const s of sessions) {
    const ip = usableAttributionIp(s.ip)
    if (!ip) continue
    affiliateIpHashes.add(hashAffiliateSignal("ip", ip, pepper))
    affiliateDeviceHashes.add(deviceHashFromIpUa(ip, s.ua ?? "", pepper))
  }

  const hourAgo = new Date(input.now.getTime() - 60 * 60 * 1000)
  const [recent] = await db
    .select({ n: count() })
    .from(affiliateReferrals)
    .where(and(eq(affiliateReferrals.affiliateId, affiliate.id), gte(affiliateReferrals.attributedAt, hourAgo)))

  const usableIp = usableAttributionIp(input.ip)
  const signupIpHash = usableIp
    ? hashAffiliateSignal("ip", usableIp, pepper)
    : hashAffiliateSignal("ip", `nomatch:${input.userId}`, pepper)
  const signupDeviceHash = usableIp
    ? deviceHashFromIpUa(usableIp, input.userAgent, pepper)
    : hashAffiliateSignal("device", `nomatch:${input.userId}`, pepper)

  const fraud = evaluateReferralFraud({
    affiliateUserId: affiliate.userId,
    referredUserId: input.userId,
    affiliateEmail: affiliateUser?.email ?? "",
    referredEmail: input.email,
    signupIpHash,
    signupDeviceHash,
    affiliateIpHashes: [...affiliateIpHashes],
    affiliateDeviceHashes: [...affiliateDeviceHashes],
    recentSignupsOnCode: (recent?.n ?? 0) + 1,
  })

  let status: "active" | "flagged_fraud" | "revoked" = "active"
  let fraudReason: string | null = null
  if (!fraud.ok) {
    status = fraud.status
    fraudReason = fraud.reason
  }

  let firstClickAt = new Date(payload.iat * 1000)
  if (payload.clickId) {
    const [click] = await db
      .select({ createdAt: affiliateClicks.createdAt })
      .from(affiliateClicks)
      .where(eq(affiliateClicks.id, payload.clickId))
      .limit(1)
    if (click?.createdAt) firstClickAt = click.createdAt
  }

  const expiresAt = attributionExpiresAt(input.now, affiliate.termMonths)

  try {
    await db
      .insert(affiliateReferrals)
      .values({
        affiliateId: affiliate.id,
        referredUserId: input.userId,
        code: codeLower,
        campaign: payload.campaign,
        clickId: payload.clickId,
        firstClickAt,
        attributedAt: input.now,
        attributionExpiresAt: expiresAt,
        status,
        fraudReason,
      })
      .onConflictDoNothing()
  } finally {
    await clearAttributionCookie()
  }

  return { attributed: true }
}

export async function upsertKnownDeviceForAffiliate(input: {
  affiliateId: string
  ip: string
  userAgent: string
}): Promise<void> {
  const pepper = affiliatePepper()
  const ipHash = hashAffiliateSignal("ip", input.ip, pepper)
  const uaHash = hashAffiliateSignal("ua", input.userAgent, pepper)
  const deviceHash = deviceHashFromIpUa(input.ip, input.userAgent, pepper)
  await db
    .insert(affiliateKnownDevices)
    .values({
      affiliateId: input.affiliateId,
      ipHash,
      uaHash,
      deviceHash,
      lastSeenAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [affiliateKnownDevices.affiliateId, affiliateKnownDevices.ipHash, affiliateKnownDevices.uaHash],
      set: { deviceHash, lastSeenAt: sql`CURRENT_TIMESTAMP` },
    })
}