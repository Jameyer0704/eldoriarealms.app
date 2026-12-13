"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import { claimGuestGames, recordLegalAcceptance } from "@/app/actions/auth-actions"
import { sanitizeAuthReturnPath } from "@/lib/auth-return-path"
import { toast } from "sonner"

function AuthContinueInner() {
  const searchParams = useSearchParams()
  const [message, setMessage] = useState("Finishing sign-in…")

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const next = sanitizeAuthReturnPath(searchParams.get("next"))
      const recordLegal = searchParams.get("legal") === "1"

      try {
        if (recordLegal) {
          await recordLegalAcceptance()
        }
        const { claimed } = await claimGuestGames()
        if (!cancelled && claimed > 0) {
          toast.success(
            `Welcome! ${claimed} guest ${claimed === 1 ? "game" : "games"} now belong to your account.`,
          )
        }
      } catch {
        /* session or guest claim is best-effort */
      }

      if (!cancelled) {
        setMessage("Entering the realm…")
        window.location.assign(next)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [searchParams])

  return (
    <div className="min-h-dvh bg-arcane flex flex-col items-center justify-center gap-4 text-muted-foreground">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="text-sm">{message}</p>
    </div>
  )
}

export default function AuthContinuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-arcane flex items-center justify-center text-muted-foreground text-sm">
          Finishing sign-in…
        </div>
      }
    >
      <AuthContinueInner />
    </Suspense>
  )
}