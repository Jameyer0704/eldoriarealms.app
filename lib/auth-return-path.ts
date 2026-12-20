/**
 * Open-redirect-safe relative return paths for post-auth navigation.
 * Only same-origin path strings (leading `/`, not `//`) are accepted.
 */

export type SocialProviderAvailability = {
  google: boolean
  apple: boolean
}

const RETURN_BASE = "https://auth-return.invalid"

/**
 * Same-origin relative path only.
 * Rejects protocol-relative URLs (`//evil`), backslash tricks (`/\evil`,
 * `/\\evil`), control characters the URL parser strips (`/\t/evil` → `//evil`),
 * encoded forms of those, and `/auth/continue` (that page navigates itself).
 */
export function sanitizeAuthReturnPath(
  raw: string | null | undefined,
  fallback = "/",
): string {
  if (raw == null) return fallback
  const value = raw.trim()
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback

  let decoded = value
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return fallback
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.startsWith("/\\")) return fallback
  if (decoded.includes("\\") || decoded.includes("://")) return fallback
  if (/[\u0000-\u001F\u007F]/.test(decoded)) return fallback

  let url: URL
  try {
    url = new URL(decoded, RETURN_BASE)
  } catch {
    return fallback
  }
  if (url.origin !== RETURN_BASE || url.username || url.password) return fallback

  const path = url.pathname
  if (path === "/auth/continue" || path.startsWith("/auth/continue/")) return fallback

  return `${url.pathname}${url.search}${url.hash}`
}

export function resolveAuthReturnFromSearchParams(input: {
  next?: string | null
  redirect?: string | null
}): string {
  return sanitizeAuthReturnPath(input.next ?? input.redirect ?? undefined)
}

/** Better Auth `callbackURL` after OAuth — runs guest-claim + optional legal record. */
export function buildSocialAuthCallbackURL(
  returnPath: string,
  opts?: { recordLegal?: boolean },
): string {
  const next = sanitizeAuthReturnPath(returnPath)
  const params = new URLSearchParams({ next })
  if (opts?.recordLegal) params.set("legal", "1")
  return `/auth/continue?${params.toString()}`
}

export function authSwitchHref(mode: "login" | "signup", returnPath: string): string {
  const base = mode === "login" ? "/login" : "/signup"
  const next = sanitizeAuthReturnPath(returnPath)
  if (next === "/") return base
  return `${base}?next=${encodeURIComponent(next)}`
}

export function signupRedirect(returnPath: string): string {
  return authSwitchHref("signup", returnPath)
}

export function parseSocialProvider(
  raw: string | null | undefined,
): "google" | "apple" | null {
  return raw === "google" || raw === "apple" ? raw : null
}

/** Login OAuth failures land here so first-time users can be sent through signup age. */
export function buildSocialAuthErrorCallbackURL(
  returnPath: string,
  provider: "google" | "apple",
): string {
  const next = sanitizeAuthReturnPath(returnPath)
  const params = new URLSearchParams({ social: provider })
  if (next !== "/") params.set("next", next)
  return `/login?${params.toString()}`
}

export function signupSocialResumeHref(
  returnPath: string,
  provider: "google" | "apple",
): string {
  const next = sanitizeAuthReturnPath(returnPath)
  const params = new URLSearchParams({ social: provider })
  if (next !== "/") params.set("next", next)
  return `/signup?${params.toString()}`
}

export const SOCIAL_SIGNUP_AGE_ERROR = "unable_to_create_user"

export function guestContinueHref(returnPath: string): string {
  return authSwitchHref("signup", returnPath)
}