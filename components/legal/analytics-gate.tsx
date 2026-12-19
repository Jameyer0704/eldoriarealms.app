"use client"

import { useEffect, useState } from "react"
import { Analytics } from "@vercel/analytics/next"
import { analyticsAllowed, readCookiePrefsFromDocument } from "@/lib/legal/cookie-prefs"

function readAnalyticsAllowed(): boolean {
  const gpc =
    typeof navigator !== "undefined" &&
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  return analyticsAllowed(readCookiePrefsFromDocument(), gpc)
}

export function AnalyticsGate({ guestSession = false }: { guestSession?: boolean }) {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const refresh = () => setAllowed(readAnalyticsAllowed())
    refresh()
    window.addEventListener("eldoria-cookie-prefs", refresh)
    return () => window.removeEventListener("eldoria-cookie-prefs", refresh)
  }, [])

  if (guestSession || !allowed) return null
  return <Analytics />
}