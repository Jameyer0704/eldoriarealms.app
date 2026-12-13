import { NextResponse } from "next/server"
import { authorizeAdminOrCron } from "@/lib/affiliates/admin-auth"
import { resolveYearMonths, recomputeAffiliateMonths } from "@/lib/affiliates/statements"

export const dynamic = "force-dynamic"

async function handle(req: Request) {
  const auth = await authorizeAdminOrCron(req)
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status })
  }

  const now = new Date()
  let yearMonth: string | undefined
  const contentType = req.headers.get("content-type") ?? ""
  if (contentType.includes("application/json")) {
    try {
      const body = (await req.json()) as { yearMonth?: string }
      yearMonth = body.yearMonth
    } catch {
      yearMonth = undefined
    }
  }

  const yearMonths = resolveYearMonths(yearMonth, now)
  const stats = await recomputeAffiliateMonths({ yearMonths, now })

  return NextResponse.json({
    ok: true,
    yearMonths,
    ...stats,
  })
}

export async function GET(req: Request) {
  return handle(req)
}

export async function POST(req: Request) {
  return handle(req)
}