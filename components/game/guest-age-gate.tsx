"use client"

import Link from "next/link"
import { useState } from "react"
import { beginGuestSoloPlay } from "@/app/actions/guest-actions"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"
import { guestAgeGateLimitCopy } from "@/lib/game/guest-limit-copy"

const UNCONFIRMED_START = "Couldn’t confirm your adventure started. Return to the lobby to check your saved adventures."

type Props = {
  difficulty?: string
  onContinue: (sessionId: string, playTicket: string) => void | Promise<void>
}

export function GuestAgeGate({ difficulty, onContinue }: Props) {
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [lobbyMessage, setLobbyMessage] = useState("")

  const handleContinue = async () => {
    if (!accepted || busy || lobbyMessage) return
    setBusy(true)
    setError("")
    try {
      const result = await beginGuestSoloPlay({
        accepted: true,
        pageUrl: typeof window !== "undefined" ? window.location.pathname : "/",
        difficulty,
      })
      if (!result.ok) {
        if (result.code === "SIGNED_IN") {
          setLobbyMessage("You’re already signed in. Return to the lobby to play with your account.")
        } else if (result.code === "ADVENTURE_LIMIT") {
          setLobbyMessage("You’ve reached your adventure limit. Open a saved adventure from the lobby to continue.")
        } else if (result.code === "CHECKBOX_REQUIRED") {
          setAccepted(false)
          setError("Review the agreement and check the box to confirm you’re 13 or older.")
        } else {
          setLobbyMessage(UNCONFIRMED_START)
        }
        return
      }
      await onContinue(result.sessionId, result.playTicket)
    } catch {
      setLobbyMessage(UNCONFIRMED_START)
    } finally {
      setBusy(false)
    }
  }

  if (lobbyMessage) {
    return (
      <div className="mx-auto w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-4">
        <p role="alert">{lobbyMessage}</p>
        <a href="/" className="flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-primary-foreground">
          Return to lobby
        </a>
      </div>
    )
  }

  const parts = GUEST_LEGAL_CHECKBOX_TEXT.split("Terms of Service")
  const beforeTerms = parts[0]
  const afterTerms = parts[1]?.split("Privacy Policy") ?? []
  const between = afterTerms[0] ?? ""
  const afterPrivacy = afterTerms[1] ?? ""

  return (
    <div className="mx-auto flex w-full max-w-md max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl border border-border bg-card/95 shadow-sm sm:max-h-none sm:rounded-xl">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <h2 className="text-xl font-semibold tracking-tight">Before you play</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Eldoria is for players 13 and older. {guestAgeGateLimitCopy()}
        </p>
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0"
            checked={accepted}
            disabled={busy}
            onChange={(e) => setAccepted(e.target.checked)}
          />
          <span>
            {beforeTerms}
            <Link href="/terms" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Terms of Service
            </Link>
            {between}
            <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Privacy Policy
            </Link>
            {afterPrivacy}
          </span>
        </label>
      </div>
      <div className="sticky bottom-0 shrink-0 space-y-3 border-t border-border bg-card/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          disabled={!accepted || busy}
          onClick={() => void handleContinue()}
          className="min-h-11 w-full rounded-md bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Continuing…" : "Continue"}
        </button>
      </div>
    </div>
  )
}
