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

export function countryFromHeaders(headers: Headers): string | null {
  return countryFromRequest(new Request("https://eldoria.internal", { headers }))
}