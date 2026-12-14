import { NextResponse } from "next/server"
import { countryFromHeaders, countryFromRequest } from "@/lib/geo/vercel-country"

export const US_PURCHASE_BLOCKED_MESSAGE = "Purchases are available to US customers only"

/** True when geo header is present and not US. Missing header allows checkout (local dev). */
export function isUsPurchaseGeoBlocked(country: string | null): boolean {
  if (country === null) return false
  return country !== "US"
}

export function usPurchaseGeoBlocked(req: Request): boolean {
  return isUsPurchaseGeoBlocked(countryFromRequest(req))
}

export function usPurchasesAllowedFromHeaders(headers: Headers): boolean {
  return !isUsPurchaseGeoBlocked(countryFromHeaders(headers))
}

export function usPurchaseBlockedResponse(): NextResponse {
  return NextResponse.json({ error: US_PURCHASE_BLOCKED_MESSAGE }, { status: 403 })
}