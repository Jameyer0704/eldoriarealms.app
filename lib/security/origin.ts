/**
 * CSRF posture for custom POST route handlers. Better Auth covers /api/auth;
 * every other state-changing route should call assertSameOrigin first.
 *
 * Browsers always send an Origin header on cross-site (and fetch) POSTs, so a
 * present-but-mismatched Origin is a definite cross-site request. A missing
 * Origin means a non-browser client — those cannot ride a victim's cookies, so
 * they are allowed through (auth still applies).
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin")
  if (!origin) return true
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  if (!host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** Returns a 403 response when the request is cross-origin, else null. */
export function rejectCrossOrigin(req: Request): Response | null {
  if (isSameOrigin(req)) return null
  return Response.json({ error: "Cross-origin request rejected" }, { status: 403 })
}
