"use client"

import { useCallback, useEffect, useState } from "react"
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

  const onReject = () => persist({ v: 1, analytics: false })

  const hideBar = pathname === "/game" || pathname.startsWith("/game/") || hasStoredPref

  return (
    <>
      {!hideBar ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/30 bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_28px_-18px_oklch(0_0_0/0.85)]"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="mx-auto flex max-h-[84px] max-w-5xl flex-col justify-center gap-1 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <p className="min-w-0 truncate text-xs leading-tight text-foreground/90 sm:text-sm">
              Eldoria uses essential cookies to keep you signed in. Analytics stay off unless you allow them.
            </p>
            <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground sm:flex-none"
                onClick={onAccept}
              >
                Accept
              </button>
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-md border border-primary/30 px-3 text-sm sm:flex-none"
                onClick={onReject}
              >
                Decline
              </button>
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-md border border-primary/30 px-3 text-sm sm:flex-none"
                onClick={() => setDialogOpen(true)}
              >
                Manage
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <CookiePreferencesDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}