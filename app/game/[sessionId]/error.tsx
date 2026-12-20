"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { logger } from "@/lib/logger"
import { isStaleDeployClientError, tryAutoReloadForStaleDeploy } from "@/lib/client/stale-deploy"

export default function GameSessionError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    logger.error("game_load_failed", { digest: error.digest })
    if (isStaleDeployClientError(error) && tryAutoReloadForStaleDeploy()) return
  }, [error])

  if (isStaleDeployClientError(error)) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 bg-background">
        <p className="text-sm text-muted-foreground">Updating your session…</p>
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 bg-background text-center">
      <p className="text-sm text-muted-foreground max-w-sm">
        Something went wrong loading this adventure. Try again, or return to the lobby.
      </p>
      <div className="flex gap-2">
        <Button type="button" onClick={unstable_retry}>
          Try again
        </Button>
        <Button type="button" variant="outline" onClick={() => { window.location.href = "/" }}>
          Lobby
        </Button>
      </div>
    </div>
  )
}
