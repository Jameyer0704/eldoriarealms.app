import { NextResponse } from "next/server"
import { countryFromRequest, requiresWithdrawalWaiver } from "@/lib/geo/vercel-country"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const country = countryFromRequest(req)
  return NextResponse.json({
    country,
    showWithdrawalWaiver: requiresWithdrawalWaiver(country),
  })
}