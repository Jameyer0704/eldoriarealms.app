"use client"

import Link from "next/link"
import { Suspense, useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import { claimGuestGames, recordLegalAcceptance } from "@/app/actions/auth-actions"
import { sanitizeAuthReturnPath } from "@/lib/auth-return-path"
import { toast } from "sonner"

const CLAIM_ERROR = "We saved your login, but the guest story is not attached yet. Try again."

function AuthContinueInner() {
  const searchParams = useSearchParams()
  const [message, setMessage] = useState("Finishing sign-in…")
  const [phase, setPhase] = useState<"working" | "failed" | "done">("working")
  const runContinue = useCallback(async () => {
    setPhase("working")
    setMessage("Finishing sign-in…")
    const next = sanitizeAuthReturnPath(searchParams.get("next"))
    const recordLegal = searchParams.get("legal") === "1"

    try {
      if (recordLegal) {
        try {
          await recordLegalAcceptance()
        } catch {
          /* best-effort */
        }
      }
      const { claimed } = await claimGuestGames()
      if (claimed > 0) {
        toast.success(
          `Welcome! ${claimed} guest ${claimed === 1 ? "game" : "games"} now belong to your account.`,
        )
      }
      setMessage("Entering the realm…")
      setPhase("done")
      window.location.assign(next)
    } catch {
      setPhase("failed")
    }
  }, [searchParams])

  useEffect(() => {
    void runContinue()
  }, [runContinue])

  if (phase === "failed") {
    return (
      <div className="min-h-[100dvh] overflow-x-hidden bg-background flex flex-col items-center justify-center gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <p className="text-base text-muted-foreground max-w-sm">{CLAIM_ERROR}</p>
        <button
          type="button"
          className="min-h-12 w-full max-w-sm rounded-md btn-ember border-0 font-display text-base"
          onClick={() => void runContinue()}
        >
          Try again
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-primary">
          Go to the lobby
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center gap-4 text-muted-foreground">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="text-sm">{message}</p>
    </div>
  )
}

export default function AuthContinuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-background flex items-center justify-center text-muted-foreground text-base">
          Finishing sign-in…
        </div>
      }
    >
      <AuthContinueInner />
    </Suspense>
  )
}