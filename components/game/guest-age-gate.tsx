"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { beginGuestSoloPlay } from "@/app/actions/guest-actions"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"

type Props = {
  difficulty?: string
  onContinue: (sessionId: string, playTicket: string) => void | Promise<void>
}

export function GuestAgeGate({ difficulty, onContinue }: Props) {
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null)

  // The lobby overlay is `fixed inset-0`, but the page-enter animation leaves a transform on an
  // ancestor, so on tall pages the overlay is sized to the document and Continue lands below the
  // fold on phones. Portal the gate to <body> so it is fixed to the viewport instead.
  useEffect(() => {
    const overlay = anchorRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null
    if (!overlay) return
    setPortalHost(document.body)
    const prevVisibility = overlay.style.visibility
    const prevAriaHidden = overlay.getAttribute("aria-hidden")
    overlay.style.visibility = "hidden"
    overlay.setAttribute("aria-hidden", "true")
    return () => {
      overlay.style.visibility = prevVisibility
      if (prevAriaHidden === null) overlay.removeAttribute("aria-hidden")
      else overlay.setAttribute("aria-hidden", prevAriaHidden)
    }
  }, [])

  const handleContinue = async () => {
    if (!accepted || busy) return
    setBusy(true)
    setError("")
    try {
      const result = await beginGuestSoloPlay({
        accepted: true,
        pageUrl: typeof window !== "undefined" ? window.location.pathname : "/",
        difficulty,
      })
      if (!result.ok) {
        if (result.code === "AUTH_REQUIRED") {
          setError("Something went wrong starting your tale. Reload and try again.")
        } else {
          setError("Confirm you are 13 or older to play.")
        }
        return
      }
      await onContinue(result.sessionId, result.playTicket)
    } catch {
      setError("Something went wrong. Try again.")
    } finally {
      setBusy(false)
    }
  }

  const parts = GUEST_LEGAL_CHECKBOX_TEXT.split("Terms of Service")
  const beforeTerms = parts[0]
  const afterTerms = parts[1]?.split("Privacy Policy") ?? []
  const between = afterTerms[0] ?? ""
  const afterPrivacy = afterTerms[1] ?? ""

  const gate = (
    <div className="mx-auto flex w-full max-w-md max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl border border-border bg-card/95 shadow-sm sm:max-h-none sm:rounded-xl">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <h2 className="text-xl font-semibold tracking-tight">Before you play</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Eldoria is for players 13 and older. Guests can play 4 turns. A free account keeps the tale and gets 12
          turns a day.
        </p>
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0"
            checked={accepted}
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

  if (!portalHost) return <span ref={anchorRef} hidden />

  return (
    <>
      <span ref={anchorRef} hidden />
      {createPortal(
        <div
          className="fixed inset-0 z-[60] flex flex-col justify-end bg-background/80 sm:items-center sm:justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Before you play"
        >
          <div className="w-full pb-[max(0px,var(--eldoria-cookie-banner-height,0px))] sm:max-w-md sm:pb-0">{gate}</div>
        </div>,
        portalHost,
      )}
    </>
  )
}
