import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { requireAdminSession } from "@/lib/affiliates/admin-auth"
import { updateAffiliateAdmin } from "@/lib/affiliates/payouts"
import { db } from "@/lib/db/index"
import { affiliates } from "@/lib/db/schema"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const dynamic = "force-dynamic"

type Body = {
  action: string
  termMonths?: number | null
  commissionRateBps?: number
  parentAffiliateId?: string | null
  parentCode?: string | null
  w9Status?: "missing" | "received" | "not_required"
  referralId?: string
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const admin = await requireAdminSession()
  if (!admin.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: admin.status })
  }

  const { id: affiliateId } = await ctx.params
  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  let parentAffiliateId = body.parentAffiliateId
  if (body.parentCode !== undefined) {
    if (body.parentCode === null || body.parentCode === "") {
      parentAffiliateId = null
    } else {
      const [parent] = await db
        .select({ id: affiliates.id, tier: affiliates.tier })
        .from(affiliates)
        .where(eq(affiliates.code, body.parentCode.toLowerCase()))
        .limit(1)
      if (!parent || parent.tier !== "director") {
        return NextResponse.json({ error: "invalid_parent" }, { status: 422 })
      }
      parentAffiliateId = parent.id
    }
  }

  if (body.termMonths !== undefined && body.termMonths !== null) {
    if (!Number.isInteger(body.termMonths) || body.termMonths < 1) {
      return NextResponse.json({ error: "invalid_term" }, { status: 422 })
    }
  }

  if (body.commissionRateBps !== undefined) {
    if (!Number.isInteger(body.commissionRateBps) || body.commissionRateBps < 0 || body.commissionRateBps > 10000) {
      return NextResponse.json({ error: "invalid_rate" }, { status: 422 })
    }
  }

  const result = await updateAffiliateAdmin({
    affiliateId,
    adminUserId: admin.userId,
    action: body.action,
    termMonths: body.termMonths,
    commissionRateBps: body.commissionRateBps,
    parentAffiliateId,
    w9Status: body.w9Status,
    referralId: body.referralId,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }
  return NextResponse.json({ ok: true })
}