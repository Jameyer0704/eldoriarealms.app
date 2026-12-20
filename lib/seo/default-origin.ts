export const PUBLIC_HOST = "eldoriarealms.app"
export const DEFAULT_PUBLIC_ORIGIN = `https://${PUBLIC_HOST}`

const previousPublicHost = "v0-dungeons-and-dragons-game-silk.vercel.app"
/** Unrelated legacy hostname — never emit links or canonicals to it. */
const FORBIDDEN_PUBLIC_HOSTS = new Set(["eldoria.app", "www.eldoria.app"])

const isPublicHost = (host: string) =>
  host === PUBLIC_HOST || host === `www.${PUBLIC_HOST}` || host === previousPublicHost

function normalizeConfiguredOrigin(hostname: string, origin: string): string {
  if (FORBIDDEN_PUBLIC_HOSTS.has(hostname.toLowerCase())) return DEFAULT_PUBLIC_ORIGIN
  return isPublicHost(hostname) ? DEFAULT_PUBLIC_ORIGIN : origin
}

/** Public marketing URLs are independent of the OAuth callback host. */
export function siteOriginFromEnv(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim()
  if (!configured) return DEFAULT_PUBLIC_ORIGIN
  try {
    const { hostname, origin } = new URL(configured)
    return normalizeConfiguredOrigin(hostname, origin)
  } catch {
    return DEFAULT_PUBLIC_ORIGIN
  }
}

/** Keep checkout on the request's site (including preview or local test sites). */
export function requestSiteOrigin(requestUrl: string): string {
  const { hostname, origin } = new URL(requestUrl)
  return isPublicHost(hostname) ? DEFAULT_PUBLIC_ORIGIN : origin
}

/** An explicitly supplied return path may retain its query/hash, not move to another site. */
export function checkoutReturnUrl(requestUrl: string, requested: string | undefined, fallbackPath: string): string {
  const origin = requestSiteOrigin(requestUrl)
  if (requested) {
    try {
      const parsed = new URL(requested)
      if (/^https?:$/.test(parsed.protocol) && !parsed.username && !parsed.password) {
        const targetOrigin = isPublicHost(parsed.hostname) ? DEFAULT_PUBLIC_ORIGIN : parsed.origin
        if (targetOrigin === origin) return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`
      }
    } catch { /* fall through to this checkout's known return path */ }
  }
  return new URL(fallbackPath, origin).href
}
