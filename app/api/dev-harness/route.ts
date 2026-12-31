import { NextResponse } from "next/server"
import { isDevHarnessEnabled } from "@/lib/dev-harness/gate"
import {
  createHarnessSignedInSession,
  
  revokeHarnessSignedInSessions,
  HARNESS_SESSION_COOKIE,
} from "@/lib/dev-harness/identity"
import { ensureHarnessLocalSecrets } from "@/lib/dev-harness/gate"
import { GUEST_ACCEPT_COOKIE, GUEST_USER_COOKIE } from "@/lib/auth/guest-age-token"

export const dynamic = "force-dynamic"

/**
 * Dev-only helper for QA. 404 unless ELDORIA_DEV_HARNESS=1 and not production.
 *   GET /api/dev-harness?as=signed-in[&next=/]  set a synthetic signed-in session cookie
 *   GET /api/dev-harness?as=guest[&next=/]      clear signed-in + guest cookies (start fresh as guest)
 *   GET /api/dev-harness?as=sign-out[&next=/]   revoke the synthetic session and clear cookies
 *   GET /api/dev-harness                        status
 */
export async function GET(req: Request) {
  if (!isDevHarnessEnabled()) return new NextResponse("Not found", { status: 404 })
  ensureHarnessLocalSecrets()
  const url = new URL(req.url)
  const as = url.searchParams.get("as")
  const nextParam = url.searchParams.get("next") ?? "/"
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/"

  if (!as) {
    return NextResponse.json({ harness: true, store: process.env.ELDORIA_DEV_HARNESS_STORE ?? ":memory:" })
  }

  const res = NextResponse.redirect(new URL(next, url.origin))
  const clearAll = () => {
    res.cookies.set(HARNESS_SESSION_COOKIE, "", { path: "/", maxAge: 0 })
    res.cookies.set(GUEST_USER_COOKIE, "", { path: "/", maxAge: 0 })
    res.cookies.set(GUEST_ACCEPT_COOKIE, "", { path: "/", maxAge: 0 })
  }

  if (as === "signed-in") {
    const { cookieValue } = await createHarnessSignedInSession()
    res.cookies.set(GUEST_USER_COOKIE, "", { path: "/", maxAge: 0 })
    res.cookies.set(GUEST_ACCEPT_COOKIE, "", { path: "/", maxAge: 0 })
    res.headers.append(
      "set-cookie",
      HARNESS_SESSION_COOKIE + "=" + cookieValue + "; Path=/; HttpOnly; SameSite=Lax",
    )
    return res
  }
  if (as === "guest") {
    clearAll()
    return res
  }
  if (as === "sign-out") {
    await revokeHarnessSignedInSessions()
    clearAll()
    return res
  }
  return NextResponse.json({ error: "unknown as", allowed: ["signed-in", "guest", "sign-out"] }, { status: 400 })
}
