// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs"
import { analyticsAllowed, parseCookiePrefs } from "@/lib/legal/cookie-prefs"

function readAnalyticsAllowedAtInit(): boolean {
  let gpc = false
  if (typeof navigator !== "undefined") {
    gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  }
  if (gpc) return false

  if (typeof document === "undefined") return false
  const match = document.cookie
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("eldoria_cookie_prefs="))
  const raw = match ? match.slice("eldoria_cookie_prefs=".length) : null
  const prefs = raw ? parseCookiePrefs(decodeURIComponent(raw)) : null
  return analyticsAllowed(prefs, gpc)
}

const replayAllowed = readAnalyticsAllowedAtInit()

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  tracesSampleRate: 0.1,

  debug: false,

  replaysOnErrorSampleRate: replayAllowed ? 1.0 : 0,
  replaysSessionSampleRate: replayAllowed ? 0.1 : 0,

  integrations: replayAllowed
    ? [
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ]
    : [],
})