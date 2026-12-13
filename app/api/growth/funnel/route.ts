import { analyticsAllowed, COOKIE_PREFS_NAME, parseCookiePrefs } from "@/lib/legal/cookie-prefs"
import { logger } from "@/lib/logger"
import { clientIp, checkRateLimit } from "@/lib/security/rate-limit"
import { rejectCrossOrigin } from "@/lib/security/origin"

const STAGES = new Set(["landing", "signup", "upgrade_click"])

export async function POST(req: Request) {
  const crossOrigin = rejectCrossOrigin(req)
  if (crossOrigin) return crossOrigin

  let stage: string
  try {
    const body = (await req.json()) as { stage?: unknown }
    stage = typeof body.stage === "string" ? body.stage : ""
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 })
  }

  if (!STAGES.has(stage)) {
    return Response.json({ error: "Unknown stage" }, { status: 400 })
  }

  const cookieHeader = req.headers.get("cookie") ?? ""
  const match = cookieHeader
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${COOKIE_PREFS_NAME}=`))
  const rawCookie = match ? decodeURIComponent(match.slice(COOKIE_PREFS_NAME.length + 1)) : null
  const gpc = req.headers.get("sec-gpc") === "1"

  if (!analyticsAllowed(parseCookiePrefs(rawCookie), gpc)) {
    return new Response(null, { status: 204 })
  }

  const rate = await checkRateLimit(`funnel:${clientIp(req)}`, { limit: 30, windowSeconds: 3600 })
  if (!rate.allowed) {
    return new Response(null, { status: 204 })
  }

  logger.info("funnel_beacon", { stage })
  return new Response(null, { status: 204 })
}