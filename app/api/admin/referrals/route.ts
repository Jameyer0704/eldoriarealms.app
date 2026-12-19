import { NextResponse } from "next/server"
import { requireOwnerSession } from "@/lib/affiliates/director-auth"
import { createCampaignLink, setCampaignLinkStatus } from "@/lib/affiliates/director-links"
import { loadDirectorDashboard, refreshConversionSnapshots } from "@/lib/affiliates/director-queries"
import { siteOrigin } from "@/lib/affiliates/origin"
import { rejectCrossOrigin } from "@/lib/security/origin"

export const dynamic = "force-dynamic"

type PostBody = {
  action?: string
  code?: string
  label?: string
  linkId?: string
  status?: "active" | "paused"
}

export async function GET() {
  const gate = await requireOwnerSession()
  if (!gate.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: gate.status })
  }
  await refreshConversionSnapshots()
  const origin = await siteOrigin()
  const dashboard = await loadDirectorDashboard(origin)
  return NextResponse.json(dashboard)
}

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  const gate = await requireOwnerSession()
  if (!gate.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: gate.status })
  }

  let body: PostBody
  try {
    body = (await req.json()) as PostBody
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  if (body.action === "create_link") {
    if (!body.code || !body.label) {
      return NextResponse.json({ error: "missing_fields" }, { status: 422 })
    }
    const result = await createCampaignLink({
      ownerUserId: gate.userId,
      code: body.code,
      label: body.label,
    })
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 422 })
    }
    return NextResponse.json(result)
  }

  if (body.action === "set_status") {
    if (!body.linkId || (body.status !== "active" && body.status !== "paused")) {
      return NextResponse.json({ error: "missing_fields" }, { status: 422 })
    }
    const result = await setCampaignLinkStatus(gate.userId, body.linkId, body.status)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: "unknown_action" }, { status: 400 })
}