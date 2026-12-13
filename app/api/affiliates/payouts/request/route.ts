import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/auth"
import { requestAffiliatePayout } from "@/lib/affiliates/payouts"
import { MIN_PAYOUT_CENTS } from "@/lib/affiliates/constants"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "sign_in_required" }, { status: 401 })
  }

  const result = await requestAffiliatePayout(session.user.id)
  if (!result.ok) {
    const payload: Record<string, unknown> = { error: result.error }
    if (result.balanceCents !== undefined) {
      payload.balanceCents = result.balanceCents
      payload.minimumCents = MIN_PAYOUT_CENTS
    }
    return NextResponse.json(payload, { status: result.status })
  }

  return NextResponse.json({
    ok: true,
    payoutId: result.payoutId,
    amountCents: result.amountCents,
    status: result.status,
  })
}