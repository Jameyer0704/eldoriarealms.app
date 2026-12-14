const EU_UK = new Set([
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "GB",
  "UK",
])

/** ISO country from Vercel geo header, or null when absent or invalid. */
export function countryFromRequest(req: Request): string | null {
  const raw =
    req.headers.get("x-vercel-ip-country") ??
    req.headers.get("X-Vercel-IP-Country")
  if (!raw) return null
  const code = raw.trim().toUpperCase()
  if (code.length !== 2) return null
  return code === "UK" ? "GB" : code
}

/** EU, UK, and unknown country (show withdrawal waiver per product policy). */
export function requiresWithdrawalWaiver(country: string | null): boolean {
  if (!country) return true
  return EU_UK.has(country)
}