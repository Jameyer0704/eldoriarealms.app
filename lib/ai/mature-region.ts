import {
  EXPLICIT_TEXT_BLOCKED_STATES,
  isExplicitTextBlockedState,
} from "@/lib/ai/explicit-state-blocklist"

export type RegionGateRequest = {
  headers?: Headers | Readonly<Record<string, string | undefined>>
  /** Stripe customer billing state (2-letter), when known server-side. */
  stripeBillingState?: string | null
}

export type ExplicitRegionGeoInput = {
  country: string | null
  region: string | null
  billingState?: string | null
}

const COUNTRY_HEADER = "x-vercel-ip-country"
const REGION_HEADER = "x-vercel-ip-country-region"

function readRequestHeader(
  req: RegionGateRequest | undefined,
  name: string,
): string | undefined {
  const headers = req?.headers
  if (!headers) return undefined
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    return headers.get(name) ?? undefined
  }
  const needle = name.toLowerCase()
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === needle && value) return value
  }
  return undefined
}

const US_REGIONS = new Set((
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT " +
  "NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY"
).split(" "))

function normalizeUsStateCode(raw: string | null | undefined): string | null {
  if (!raw) return null
  const code = raw.trim().toUpperCase()
  if (!US_REGIONS.has(code)) return null
  return code
}

/**
 * §11.1 blocked-state check from geo + Stripe billing (pure; no US-only requirement).
 */
export function isRegionBlockedForExplicit(input: ExplicitRegionGeoInput): boolean {
  const ipBlocked =
    input.country?.trim().toUpperCase() === "US" &&
    !!input.region &&
    isExplicitTextBlockedState(input.region.toUpperCase())
  const billingBlocked =
    !!input.billingState &&
    isExplicitTextBlockedState(input.billingState.toUpperCase())
  return ipBlocked || billingBlocked
}

/** A missing or unknown location is not evidence of eligibility. */
export function isRegionEligibleForExplicitGeo(input: ExplicitRegionGeoInput): boolean {
  return input.country?.trim().toUpperCase() === "US" &&
    normalizeUsStateCode(input.region) !== null && !isRegionBlockedForExplicit(input)
}

/**
 * Explicit narration is US-only. Blocked if IP geo or Stripe billing state hits
 * {@link EXPLICIT_TEXT_BLOCKED_STATES}, or if country / IP region is missing or unknown.
 */
export function isRegionEligibleForExplicit(
  req?: RegionGateRequest,
  blocklist: readonly string[] = EXPLICIT_TEXT_BLOCKED_STATES,
): boolean {
  const country = readRequestHeader(req, COUNTRY_HEADER)?.trim().toUpperCase() ?? null
  if (!country || country !== "US") return false

  const region = normalizeUsStateCode(readRequestHeader(req, REGION_HEADER))
  if (!region) return false

  const blocked = new Set(blocklist.map((s) => s.trim().toUpperCase()))
  if (blocked.has(region)) return false

  const billingState = normalizeUsStateCode(req?.stripeBillingState)
  if (billingState && blocked.has(billingState)) return false

  return true
}

export function readGeoFromRequest(req?: RegionGateRequest): {
  country: string | null
  region: string | null
  stripeBillingState: string | null
} {
  const country =
    readRequestHeader(req, COUNTRY_HEADER)?.trim().toUpperCase() ?? null
  const region = normalizeUsStateCode(readRequestHeader(req, REGION_HEADER))
  const stripeBillingState = normalizeUsStateCode(req?.stripeBillingState)
  return { country, region, stripeBillingState }
}

export const EXPLICIT_REGION_BLOCKED_USER_NOTICE =
  "Explicit text is unavailable in your state. Your story continues at Steamy."