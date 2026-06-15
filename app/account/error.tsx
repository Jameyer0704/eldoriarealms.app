"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react"

/**
 * Error boundary for the account route. The page touches the DB and billing
 * provider; if any of those fail we show a recoverable fallback instead of a
 * blank panel. `reset()` re-renders the segment to retry the server fetch.
 */
export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Account page error:", error)
  }, [error])

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground flex items-center justify-center px-4">
      <div className="panel-ornate p-8 max-w-md w-full text-center space-y-4">
        <div className="size-12 rounded-full bg-destructive/15 flex items-center justify-center mx-auto">
          <AlertTriangle className="size-6 text-destructive" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl text-gilt tracking-wide">Something went awry</h1>
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t load your account just now. This is usually temporary — try again in a moment.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
          <Button onClick={reset} className="btn-ember border-0">
            <RotateCcw className="size-3.5 mr-1.5" />
            Try again
          </Button>
          <Button asChild variant="outline" className="btn-rune border-0">
            <Link href="/">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Back to Lobby
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
