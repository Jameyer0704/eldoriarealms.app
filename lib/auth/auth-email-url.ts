import { DEFAULT_PUBLIC_ORIGIN, siteOriginFromEnv } from "@/lib/seo/default-origin"

/** Public site origin for links in email (not OAuth callback baseURL). */
export function configuredPublicAppOrigin(): string {
  const fromAuth = process.env.BETTER_AUTH_URL?.trim()
  if (fromAuth) return siteOriginFromEnv()
  const nextPublic = process.env.NEXT_PUBLIC_APP_URL?.trim()
  if (nextPublic) {
    try {
      const { hostname, origin } = new URL(nextPublic.replace(/\/$/, "") || nextPublic)
      if (hostname === "eldoria.app" || hostname === "www.eldoria.app") return DEFAULT_PUBLIC_ORIGIN
      return origin
    } catch {
      return DEFAULT_PUBLIC_ORIGIN
    }
  }
  return DEFAULT_PUBLIC_ORIGIN
}

/** Base URL without trailing slash (checkout fallbacks when no Request). */
export function configuredAppBaseUrl(): string {
  return configuredPublicAppOrigin().replace(/\/$/, "")
}

/**
 * Better Auth may build action links from the deployment host when BETTER_AUTH_URL
 * is unset. In production, send players to the public apex instead.
 */
export function rewriteAuthEmailActionUrl(url: string): string {
  if (process.env.NODE_ENV !== "production") return url
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  const target = new URL(configuredPublicAppOrigin())
  parsed.protocol = target.protocol
  parsed.hostname = target.hostname
  parsed.port = target.port
  return parsed.toString()
}