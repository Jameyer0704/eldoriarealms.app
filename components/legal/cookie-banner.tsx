"use client"

import { useCallback, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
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
          className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="max-w-lg mx-auto panel-ornate p-4 space-y-3 shadow-lg">
            <p className="text-sm text-muted-foreground">
              Eldoria uses essential cookies to keep you signed in. Analytics stay off unless you allow them.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
              <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onAccept}>
                Accept analytics
              </Button>
              <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onReject}>
                Reject analytics
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full sm:w-auto"
                onClick={() => setDialogOpen(true)}
              >
                Manage
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      <CookiePreferencesDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}