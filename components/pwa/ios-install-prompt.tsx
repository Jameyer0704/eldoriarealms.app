"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  dismissIosInstall,
  iosInstallDismissed,
  isIosSafari,
  noteLobbySession,
  shouldShowIosInstallPrompt,
} from "@/lib/pwa/ios-install"

export function IosInstallPrompt() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true
      const iosSafari = isIosSafari({
        userAgent: navigator.userAgent,
        maxTouchPoints: navigator.maxTouchPoints ?? 0,
        standalone,
      })
      const visits = noteLobbySession(localStorage, sessionStorage)
      const dismissed = iosInstallDismissed(localStorage)
      setVisible(shouldShowIosInstallPrompt({ iosSafari, visits, dismissed }))
    } catch {
      setVisible(false)
    }
  }, [])

  if (!visible) return null

  return (
    <section
      role="region"
      aria-label="Add Eldoria to your Home Screen"
      className="panel-ornate p-4 space-y-2 reveal reveal-4"
    >
      <h2 className="font-display text-sm text-gilt">Play Eldoria from your Home Screen</h2>
      <ol className="text-sm text-muted-foreground list-decimal pl-5 space-y-1">
        <li>Tap the Share button in Safari.</li>
        <li>Tap Add to Home Screen.</li>
      </ol>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 min-w-11"
        onClick={() => {
          dismissIosInstall(localStorage)
          setVisible(false)
        }}
      >
        Not now
      </Button>
    </section>
  )
}