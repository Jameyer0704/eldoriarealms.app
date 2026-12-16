/**
 * Keep the Google/Apple OAuth callback on the host that started sign-in.
 *
 * Better Auth builds the provider redirect_uri from BETTER_AUTH_URL, so Google
 * always returns to that one host (the silk alias in production). The signed
 * OAuth state cookie, though, is set on whichever host the player used to start
 * sign-in. Players who start on the production apex (eldoriarealms.app) come
 * back on the silk alias without that cookie, and Better Auth rejects the
 * callback with "State mismatch: State not persisted correctly".
 *
 * The state cookie is host-only, so when the callback arrives without it on the
 * redirect_uri host, forward the untouched callback (code + state) to the other
 * production host, where the cookie lives. The state check itself is unchanged.
 */

export const OAUTH_CALLBACK_HOST_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["v0-dungeons-and-dragons-game-silk.vercel.app", "eldoriarealms.app"],
]

const CALLBACK_PATH = /^\/api\/auth\/callback\/[a-z0-9_-]+$/i

function hasStateCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false
  return cookieHeader.split(";").some((part) => {
    const eq = part.indexOf("=")
    if (eq < 0) return false
    const name = part.slice(0, eq).trim()
    const value = part.slice(eq + 1).trim()
    return /(^|[.-])better-auth\.state$/.test(name) && value.length > 0
  })
}

function pairedHost(host: string): string | null {
  for (const [a, b] of OAUTH_CALLBACK_HOST_PAIRS) {
    if (host === a) return b
    if (host === b) return a
  }
  return null
}

/**
 * Returns the URL to forward this OAuth callback to, or null to handle it here.
 * Only GET callbacks for a known production host pair, carrying code or error
 * plus state, and missing the state cookie, are forwarded.
 */
export function oauthCallbackHostRedirect(req: Request): URL | null {
  if (req.method !== "GET") return null
  const url = new URL(req.url)
  if (!CALLBACK_PATH.test(url.pathname)) return null
  if (!url.searchParams.get("state")) return null
  if (!url.searchParams.get("code") && !url.searchParams.get("error")) return null

  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host)
    .split(",")[0]!
    .trim()
    .toLowerCase()
  const target = pairedHost(host)
  if (!target) return null
  if (hasStateCookie(req.headers.get("cookie"))) return null
  // Loop guard: a callback is forwarded at most once.
  if (url.searchParams.get("state_host_retry") === "1") return null

  const next = new URL(url.pathname + url.search, "https://" + target)
  next.searchParams.set("state_host_retry", "1")
  return next
}
