import "server-only"
import { and, count, eq, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliateCampaignClicks,
  affiliateCampaignLinks,
  affiliateConversions,
  affiliateMonthlyStatements,
  affiliatePayouts,
  affiliateReferrals,
  affiliates,
  subscription,
} from "@/lib/db/schema"
import { getAuthSession } from "@/lib/auth"
import { isOwnerUser } from "@/lib/billing/owner-access"
import { getWithdrawableBalanceCents } from "@/lib/affiliates/payouts"
import { conversionFromSubscription, owedCents, type DirectorLinkStats, type DirectorPayoutOwed } from "@/lib/affiliates/director-math"
import { directorReferralUrl, ensureDirectorAffiliate } from "@/lib/affiliates/director-links"

export interface DirectorDashboard {
  originHost: string
  links: Array<DirectorLinkStats & { url: string; status: string; campaign: string | null }>
  totals: { clicks: number; signups: number; conversions: number; owedCents: number }
  payoutsOwed: DirectorPayoutOwed[]
}

export async function refreshConversionSnapshots(): Promise<number> {
  const rows = await db
    .select({
      referralId: affiliateReferrals.id,
      affiliateId: affiliateReferrals.affiliateId,
      referredUserId: affiliateReferrals.referredUserId,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      status: subscription.status,
      plan: subscription.plan,
    })
    .from(affiliateReferrals)
    .innerJoin(subscription, eq(affiliateReferrals.referredUserId, subscription.referenceId))

  let upserted = 0
  for (const row of rows) {
    if (
      !conversionFromSubscription({
        referredUserId: row.referredUserId,
        stripeSubscriptionId: row.stripeSubscriptionId,
        status: row.status,
      })
    ) {
      continue
    }
    const subId = row.stripeSubscriptionId!.trim()
    await db
      .insert(affiliateConversions)
      .values({
        id: crypto.randomUUID(),
        referralId: row.referralId,
        affiliateId: row.affiliateId,
        referredUserId: row.referredUserId,
        stripeSubscriptionId: subId,
        plan: row.plan,
      })
      .onConflictDoNothing()
    upserted += 1
  }
  return upserted
}

async function clickCountForLink(linkId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(affiliateCampaignClicks)
    .where(eq(affiliateCampaignClicks.linkId, linkId))
  return row?.n ?? 0
}

async function signupCountForCode(affiliateId: string, code: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(affiliateReferrals)
    .where(
      and(
        eq(affiliateReferrals.affiliateId, affiliateId),
        eq(affiliateReferrals.code, code),
        eq(affiliateReferrals.status, "active"),
      ),
    )
  return row?.n ?? 0
}

async function conversionCountForCode(affiliateId: string, code: string): Promise<number> {
  const referrals = await db
    .select({ id: affiliateReferrals.id })
    .from(affiliateReferrals)
    .where(and(eq(affiliateReferrals.affiliateId, affiliateId), eq(affiliateReferrals.code, code)))
  if (referrals.length === 0) return 0
  const [row] = await db
    .select({ n: count() })
    .from(affiliateConversions)
    .where(
      inArray(
        affiliateConversions.referralId,
        referrals.map((r) => r.id),
      ),
    )
  return row?.n ?? 0
}

async function payoutOwedForAffiliate(affiliate: {
  id: string
  code: string
  commissionRateBps: number
}): Promise<DirectorPayoutOwed> {
  const pendingRows = await db
    .select({ commissionCents: affiliateMonthlyStatements.commissionCents })
    .from(affiliateMonthlyStatements)
    .where(and(eq(affiliateMonthlyStatements.affiliateId, affiliate.id), eq(affiliateMonthlyStatements.status, "pending")))
  const pendingHoldCents = pendingRows.reduce((acc, r) => acc + (r.commissionCents ?? 0), 0)

  const payableCents = await getWithdrawableBalanceCents(affiliate.id, affiliate.commissionRateBps)

  const [paidRow] = await db
    .select({
      total: sql<number>`coalesce(sum(${affiliatePayouts.amountCents}), 0)::int`,
    })
    .from(affiliatePayouts)
    .where(and(eq(affiliatePayouts.affiliateId, affiliate.id), eq(affiliatePayouts.status, "paid")))

  const paidCents = paidRow?.total ?? 0

  return {
    affiliateId: affiliate.id,
    code: affiliate.code,
    payableCents,
    pendingHoldCents,
    paidCents,
    owedCents: owedCents({ payableCents, pendingHoldCents }),
  }
}

export async function loadDirectorDashboard(origin: string): Promise<DirectorDashboard> {
  const session = await getAuthSession()
  const originHost = new URL(origin).host
  if (!session?.user?.id || !(await isOwnerUser(session.user.id))) {
    return {
      originHost,
      links: [],
      totals: { clicks: 0, signups: 0, conversions: 0, owedCents: 0 },
      payoutsOwed: [],
    }
  }

  const { affiliateId } = await ensureDirectorAffiliate(session.user.id)
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.id, affiliateId)).limit(1)
  if (!affiliate) {
    return {
      originHost,
      links: [],
      totals: { clicks: 0, signups: 0, conversions: 0, owedCents: 0 },
      payoutsOwed: [],
    }
  }

  const linkRows = await db
    .select()
    .from(affiliateCampaignLinks)
    .where(eq(affiliateCampaignLinks.affiliateId, affiliateId))
    .orderBy(affiliateCampaignLinks.createdAt)

  const links: DirectorDashboard["links"] = []
  for (const link of linkRows) {
    const stats: DirectorLinkStats = {
      linkId: link.id,
      code: link.code,
      label: link.label,
      clicks: await clickCountForLink(link.id),
      signups: await signupCountForCode(affiliateId, link.code),
      conversions: await conversionCountForCode(affiliateId, link.code),
    }
    links.push({
      ...stats,
      url: directorReferralUrl(origin, link.code),
      status: link.status,
      campaign: link.campaign,
    })
  }

  const totals = links.reduce(
    (acc, l) => ({
      clicks: acc.clicks + l.clicks,
      signups: acc.signups + l.signups,
      conversions: acc.conversions + l.conversions,
      owedCents: acc.owedCents,
    }),
    { clicks: 0, signups: 0, conversions: 0, owedCents: 0 },
  )

  const payout = await payoutOwedForAffiliate(affiliate)
  totals.owedCents = payout.owedCents

  return {
    originHost,
    links,
    totals,
    payoutsOwed: [payout],
  }
}