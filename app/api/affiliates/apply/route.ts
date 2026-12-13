import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/auth"
import { submitAffiliateApplication } from "@/lib/affiliates/apply"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const session = await getAuthSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "sign_in_required" }, { status: 401 })
  }

  let body: { acceptTerms?: boolean; payoutMethod?: string; payoutHandle?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  const result = await submitAffiliateApplication({
    userId: session.user.id,
    email: session.user.email ?? "",
    displayName: session.user.name ?? "",
    acceptTerms: !!body.acceptTerms,
    payoutMethod: body.payoutMethod ?? null,
    payoutHandle: body.payoutHandle ?? null,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }
  return NextResponse.json({ ok: true })
}