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
 * Make a Better Auth email `callbackURL` absolute on the public site so GET handlers
 * do not resolve it against BETTER_AUTH_URL (the OAuth callback host).
 */
export function absolutizeAuthEmailCallbackUrl(
  callbackURL: string,
  publicOrigin: string = configuredPublicAppOrigin(),
): string {
  const trimmed = callbackURL.trim()
  const origin = publicOrigin.replace(/\/$/, "") || DEFAULT_PUBLIC_ORIGIN
  if (!trimmed) return new URL("/", origin).href
  if (trimmed.startsWith("/")) return new URL(trimmed, origin).href
  try {
    const parsed = new URL(trimmed)
    const target = new URL(origin)
    parsed.protocol = target.protocol
    parsed.hostname = target.hostname
    parsed.port = target.port
    return parsed.href
  } catch {
    return new URL(trimmed, origin).href
  }
}

/**
 * Better Auth builds action links from BETTER_AUTH_URL. In production, email links
 * must hit the public apex and carry an absolute callbackURL on that same origin.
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
  const callbackRaw = parsed.searchParams.get("callbackURL")
  if (callbackRaw !== null) {
    parsed.searchParams.set("callbackURL", absolutizeAuthEmailCallbackUrl(callbackRaw, target.origin))
  }
  return parsed.toString()
}

/** Matches Better Auth `redirectCallback` (reset-password GET). For tests only. */
export function betterAuthResetPasswordRedirectTarget(
  callbackURL: string,
  authBaseUrl: string,
  query: Record<string, string> = { token: "test-token" },
): string {
  const url = new URL(callbackURL, authBaseUrl.replace(/\/$/, "") || authBaseUrl)
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, value)
  }
  return url.href
}