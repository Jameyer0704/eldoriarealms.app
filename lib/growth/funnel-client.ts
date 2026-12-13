import { analyticsAllowed, readCookiePrefsFromDocument } from "@/lib/legal/cookie-prefs"

const CLIENT_STAGES = ["landing", "signup", "upgrade_click"] as const

export type ClientFunnelStage = (typeof CLIENT_STAGES)[number]

export function trackFunnel(stage: ClientFunnelStage): void {
  if (typeof window === "undefined") return

  const gpc =
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  if (!analyticsAllowed(readCookiePrefsFromDocument(), gpc)) return

  try {
    const key = `eldoria_funnel_${stage}`
    if (sessionStorage.getItem(key) === "1") return
    sessionStorage.setItem(key, "1")
  } catch {
    /* privacy mode */
  }

  const body = JSON.stringify({ stage })
  if (typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon("/api/growth/funnel", new Blob([body], { type: "application/json" }))
    return
  }
  void fetch("/api/growth/funnel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  })
}