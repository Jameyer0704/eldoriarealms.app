import { EXPLICIT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"

export type RegionGateRequest = {
  headers?: Headers | Readonly<Record<string, string | undefined>>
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

function normalizeUsStateCode(raw: string | undefined): string | null {
  if (!raw) return null
  const code = raw.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return null
  return code
}

/**
 * Explicit narration is US-only. Requires Vercel geo headers; blocked or unknown US states are ineligible.
 */
export function isRegionEligibleForExplicit(
  req?: RegionGateRequest,
  blocklist: readonly string[] = EXPLICIT_BLOCKED_STATES,
): boolean {
  const country = readRequestHeader(req, COUNTRY_HEADER)?.trim().toUpperCase()
  if (!country || country !== "US") return false

  const state = normalizeUsStateCode(readRequestHeader(req, REGION_HEADER))
  if (!state) return false

  const blocked = new Set(blocklist.map((s) => s.trim().toUpperCase()))
  return !blocked.has(state)
}

export function readGeoFromRequest(req?: RegionGateRequest): {
  country: string | null
  region: string | null
} {
  const country =
    readRequestHeader(req, COUNTRY_HEADER)?.trim().toUpperCase() ?? null
  const region = normalizeUsStateCode(readRequestHeader(req, REGION_HEADER))
  return { country, region }
}