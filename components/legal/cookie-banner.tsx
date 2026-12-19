"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import {
  readCookiePrefsFromDocument,
  writeStoredCookiePrefs,
  type CookiePrefs,
} from "@/lib/legal/cookie-prefs"
import { CookiePreferencesDialog } from "./cookie-preferences-dialog"

function globalPrivacyControlEnabled(): boolean {
  return (
    typeof navigator !== "undefined" &&
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  )
}

export function CookieBanner() {
  const pathname = usePathname() ?? ""
  const [hasStoredPref, setHasStoredPref] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const [reserveHeight, setReserveHeight] = useState(0)

  const refresh = useCallback(() => {
    setHasStoredPref(readCookiePrefsFromDocument() !== null)
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener("eldoria-cookie-prefs", refresh)
    const openPrefs = () => setDialogOpen(true)
    window.addEventListener("eldoria-open-cookie-prefs", openPrefs)
    return () => {
      window.removeEventListener("eldoria-cookie-prefs", refresh)
      window.removeEventListener("eldoria-open-cookie-prefs", openPrefs)
    }
  }, [refresh])

  const [blockingOverlay, setBlockingOverlay] = useState(false)

  useEffect(() => {
    const syncOverlay = () => {
      setBlockingOverlay(document.documentElement.dataset.eldoriaOverlay === "guest-gate")
    }
    syncOverlay()
    const observer = new MutationObserver(syncOverlay)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-eldoria-overlay"] })
    return () => observer.disconnect()
  }, [])

  const hideBar =
    pathname === "/game" ||
    pathname.startsWith("/game/") ||
    hasStoredPref ||
    blockingOverlay
  const showBar = !hideBar

  useLayoutEffect(() => {
    const root = document.documentElement
    const clearBannerHeight = () => {
      root.style.setProperty("--eldoria-cookie-banner-height", "0px")
    }
    if (!showBar) {
      setReserveHeight(0)
      clearBannerHeight()
      return
    }
    const el = barRef.current
    if (!el) return
    const sync = () => {
      const height = el.offsetHeight
      setReserveHeight(height)
      root.style.setProperty("--eldoria-cookie-banner-height", `${height}px`)
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    return () => {
      observer.disconnect()
      clearBannerHeight()
    }
  }, [showBar, pathname])

  const persist = (prefs: CookiePrefs) => {
    writeStoredCookiePrefs(prefs)
    setHasStoredPref(true)
    setDialogOpen(false)
  }

  const onAccept = () => {
    const gpc = globalPrivacyControlEnabled()
    persist({ v: 1, analytics: gpc ? false : true })
    if (gpc) setDialogOpen(true)
  }

  return (
    <>
      {showBar && reserveHeight > 0 ? (
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: reserveHeight }}
          data-cookie-banner-spacer=""
        />
      ) : null}
      {showBar ? (
        <div
          ref={barRef}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-3 py-2">
            <p className="min-w-0 flex-1 break-words text-sm leading-snug text-foreground">
              Essential cookies keep you signed in. Analytics stay off unless you allow them.
            </p>
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"
              onClick={onAccept}
            >
              Accept
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 shrink-0 items-center text-sm text-foreground underline underline-offset-4"
              onClick={() => setDialogOpen(true)}
            >
              Options
            </button>
          </div>
        </div>
      ) : null}
      <CookiePreferencesDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}