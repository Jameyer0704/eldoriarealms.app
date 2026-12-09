"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import {
  CLIENT_BUILD_KEY,
  isStaleDeployClientError,
  resetDeployAutoReloadGuard,
  tryAutoReloadForStaleDeploy,
} from "@/lib/client/stale-deploy"

const VERSION_POLL_MS = 5 * 60 * 1000

/**
 * Global stale-deploy recovery: one silent reload for missing server actions / chunk errors,
 * plus optional soft toast when /api/version reports a newer build.
 */
export function DeployRecovery() {
  useEffect(() => {
    resetDeployAutoReloadGuard()

    const onRejection = (event: PromiseRejectionEvent) => {
      if (isStaleDeployClientError(event.reason) && tryAutoReloadForStaleDeploy()) {
        event.preventDefault()
      }
    }
    const onError = (event: ErrorEvent) => {
      if (isStaleDeployClientError(event.error ?? event.message) && tryAutoReloadForStaleDeploy()) {
        event.preventDefault()
      }
    }
    window.addEventListener("unhandledrejection", onRejection)
    window.addEventListener("error", onError)

    let cancelled = false
    const checkVersion = async () => {
      try {
        const res = await fetch("/api/version", { cache: "no-store" })
        if (!res.ok || cancelled) return
        const data = (await res.json()) as { buildId?: string }
        const buildId = data.buildId ?? "dev"
        const stored = sessionStorage.getItem(CLIENT_BUILD_KEY)
        if (!stored) {
          sessionStorage.setItem(CLIENT_BUILD_KEY, buildId)
          return
        }
        if (stored !== buildId) {
          toast("A new version of Eldoria is ready", {
            description: "Tap refresh to load the latest story engine.",
            duration: 120_000,
            action: {
              label: "Refresh",
              onClick: () => {
                sessionStorage.setItem(CLIENT_BUILD_KEY, buildId)
                resetDeployAutoReloadGuard()
                window.location.reload()
              },
            },
          })
        }
      } catch {
        // offline or blocked — skip
      }
    }

    void checkVersion()
    const interval = window.setInterval(() => void checkVersion(), VERSION_POLL_MS)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener("unhandledrejection", onRejection)
      window.removeEventListener("error", onError)
    }
  }, [])

  return null
}