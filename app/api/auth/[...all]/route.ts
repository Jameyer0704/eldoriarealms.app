import { toNextJsHandler } from "better-auth/next-js"
import { auth } from "@/lib/auth-server"
import { checkRateLimit, clientIp } from "@/lib/security/rate-limit"
import { oauthCallbackHostRedirect } from "@/lib/auth/oauth-callback-host"

// Handles all Better Auth endpoints, including the Stripe webhook at
// /api/auth/stripe/webhook (signature-verified by the plugin).
const handlers = toNextJsHandler(auth)

export async function GET(req: Request) {
  // OAuth callback that landed on the redirect_uri host without the state
  // cookie: forward it once to the paired production host that started sign-in.
  const forward = oauthCallbackHostRedirect(req)
  if (forward) return Response.redirect(forward, 302)
  return handlers.GET(req)
}

export async function POST(req: Request) {
  // Per-IP limiter on auth mutations (login/signup brute force). The Stripe
  // webhook is exempt: it authenticates via signature, and Stripe may burst.
  const { pathname } = new URL(req.url)
  if (!pathname.endsWith("/stripe/webhook")) {
    const rate = await checkRateLimit(`auth:${clientIp(req)}`, { limit: 30, windowSeconds: 60 })
    if (!rate.allowed) {
      return Response.json({ error: "Too many requests — try again in a minute" }, { status: 429 })
    }
  }
  return handlers.POST(req)
}
