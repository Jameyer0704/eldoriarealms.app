import { NextResponse } from "next/server"
import { requireAdminSession } from "@/lib/affiliates/admin-auth"
import { decideAffiliatePayout } from "@/lib/affiliates/payouts"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const dynamic = "force-dynamic"

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const admin = await requireAdminSession()
  if (!admin.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: admin.status })
  }

  const { id: payoutId } = await ctx.params
  let body: { action?: "approve" | "mark_paid" | "reject"; referenceNote?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  if (!body.action) {
    return NextResponse.json({ error: "action_required" }, { status: 400 })
  }

  const result = await decideAffiliatePayout({
    payoutId,
    adminUserId: admin.userId,
    action: body.action,
    referenceNote: body.referenceNote,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }
  return NextResponse.json({ ok: true })
}