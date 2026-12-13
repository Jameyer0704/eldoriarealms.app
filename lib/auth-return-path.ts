/**
 * Open-redirect-safe relative return paths for post-auth navigation.
 * Only same-origin path strings (leading `/`, not `//`) are accepted.
 */

export type SocialProviderAvailability = {
  google: boolean
  apple: boolean
}

export function sanitizeAuthReturnPath(
  raw: string | null | undefined,
  fallback = "/",
): string {
  if (raw == null) return fallback
  const value = raw.trim()
  if (!value.startsWith("/") || value.startsWith("//")) return fallback
  if (value.includes("\\") || value.includes("://")) return fallback
  if (/[\0\r\n]/.test(value)) return fallback
  return value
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