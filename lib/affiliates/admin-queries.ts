import "server-only"
import { asc, desc, eq, inArray } from "drizzle-orm"
import { db } from "@/lib/db/index"
import {
  affiliatePayouts,
  affiliateReferrals,
  affiliates,
  user,
} from "@/lib/db/schema"

export interface AdminAffiliateListRow {
  id: string
  code: string
  email: string
  status: string
  tier: string
  w9Status: string
  commissionRateBps: number
  termMonths: number | null
}

export interface AdminFraudRow {
  referralId: string
  affiliateId: string
  affiliateCode: string
  fraudReason: string | null
  referredEmail: string
  attributedAt: Date
}

export interface AdminPayoutRow {
  id: string
  affiliateId: string
  affiliateCode: string
  amountCents: number
  method: string
  payoutHandle: string
  status: string
  requestedAt: Date
}

export interface AdminAffiliateConsoleData {
  pending: AdminAffiliateListRow[]
  active: AdminAffiliateListRow[]
  directors: { id: string; code: string }[]
  fraud: AdminFraudRow[]
  payouts: AdminPayoutRow[]
}

async function affiliateRows(whereStatus: string[]): Promise<AdminAffiliateListRow[]> {
  const rows = await db
    .select({
      id: affiliates.id,
      code: affiliates.code,
      status: affiliates.status,
      tier: affiliates.tier,
      w9Status: affiliates.w9Status,
      commissionRateBps: affiliates.commissionRateBps,
      termMonths: affiliates.termMonths,
      email: user.email,
    })
    .from(affiliates)
    .innerJoin(user, eq(affiliates.userId, user.id))
    .where(inArray(affiliates.status, whereStatus))
    .orderBy(asc(affiliates.createdAt))

  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    email: r.email,
    status: r.status,
    tier: r.tier,
    w9Status: r.w9Status,
    commissionRateBps: r.commissionRateBps,
    termMonths: r.termMonths,
  }))
}

export async function loadAdminAffiliateConsole(): Promise<AdminAffiliateConsoleData> {
  const [pending, active, directors, fraudRows, payoutRows] = await Promise.all([
    affiliateRows(["pending"]),
    affiliateRows(["active", "paused"]),
    db
      .select({ id: affiliates.id, code: affiliates.code })
      .from(affiliates)
      .where(eq(affiliates.tier, "director"))
      .orderBy(asc(affiliates.code)),
    db
      .select({
        referralId: affiliateReferrals.id,
        affiliateId: affiliateReferrals.affiliateId,
        affiliateCode: affiliates.code,
        fraudReason: affiliateReferrals.fraudReason,
        referredEmail: user.email,
        attributedAt: affiliateReferrals.attributedAt,
      })
      .from(affiliateReferrals)
      .innerJoin(affiliates, eq(affiliateReferrals.affiliateId, affiliates.id))
      .innerJoin(user, eq(affiliateReferrals.referredUserId, user.id))
      .where(eq(affiliateReferrals.status, "flagged_fraud"))
      .orderBy(desc(affiliateReferrals.attributedAt)),
    db
      .select({
        id: affiliatePayouts.id,
        affiliateId: affiliatePayouts.affiliateId,
        affiliateCode: affiliates.code,
        amountCents: affiliatePayouts.amountCents,
        method: affiliatePayouts.method,
        payoutHandle: affiliatePayouts.payoutHandle,
        status: affiliatePayouts.status,
        requestedAt: affiliatePayouts.requestedAt,
      })
      .from(affiliatePayouts)
      .innerJoin(affiliates, eq(affiliatePayouts.affiliateId, affiliates.id))
      .where(inArray(affiliatePayouts.status, ["pending_approval", "approved"]))
      .orderBy(asc(affiliatePayouts.requestedAt)),
  ])

  return {
    pending,
    active,
    directors,
    fraud: fraudRows,
    payouts: payoutRows,
  }
}