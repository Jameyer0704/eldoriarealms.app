import { EXPLICIT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"

export type RegionGateRequest = {
  headers?: Headers | Readonly<Record<string, string | undefined>>
  /** Stripe customer billing state (2-letter), when known server-side. */
  stripeBillingState?: string | null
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

function normalizeUsStateCode(raw: string | null | undefined): string | null {
  if (!raw) return null
  const code = raw.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return null
  return code
}

function stateIsBlocked(
  code: string | null,
  blocked: ReadonlySet<string>,
): boolean {
  return code !== null && blocked.has(code)
}

/**
 * Explicit narration is US-only. Blocked if IP geo or Stripe billing state hits the legal list,
 * or if country / IP region is missing or unknown.
 */
export function isRegionEligibleForExplicit(
  req?: RegionGateRequest,
  blocklist: readonly string[] = EXPLICIT_BLOCKED_STATES,
): boolean {
  const country = readRequestHeader(req, COUNTRY_HEADER)?.trim().toUpperCase()
  if (!country || country !== "US") return false

  const blocked = new Set(blocklist.map((s) => s.trim().toUpperCase()))

  const ipState = normalizeUsStateCode(readRequestHeader(req, REGION_HEADER))
  if (!ipState) return false
  if (stateIsBlocked(ipState, blocked)) return false

  const billingState = normalizeUsStateCode(req?.stripeBillingState)
  if (billingState && stateIsBlocked(billingState, blocked)) return false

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