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

  const hideBar = pathname === "/game" || pathname.startsWith("/game/") || hasStoredPref

  return (
    <>
      {!hideBar ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/30 bg-background pb-[env(safe-area-inset-bottom)]"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2 sm:gap-5">
            <p className="min-w-0 flex-1 break-words text-[.8125rem] leading-snug text-secondary-foreground sm:text-sm">
              Essential cookies keep you signed in. Analytics stay off unless you allow them.
            </p>
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-md border border-primary/60 text-primary px-3 hover:bg-primary hover:text-primary-foreground text-sm font-medium"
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
