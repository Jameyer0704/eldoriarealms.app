"use client"

import Link from "next/link"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { guestSavePromptLimitCopy } from "@/lib/game/guest-limit-copy"
import {
  saveStoryLoginHref,
  saveStorySignupHref,
  shouldShowGuestSavePrompt,
} from "@/lib/game/save-story"

type Props = {
  sessionId: string
  guestTurnsUsed: number
  dismissed: boolean
  capRefused?: boolean
  onDismiss?: () => void
}

const BODY = guestSavePromptLimitCopy()

export function GuestSavePrompt({ sessionId, guestTurnsUsed, dismissed, capRefused = false, onDismiss }: Props) {
  const atLimit = capRefused || guestTurnsUsed >= GUEST_TURN_CAP
  if (!shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed, dismissed, capRefused })) return null

  const signupHref = saveStorySignupHref(sessionId)
  const loginHref = saveStoryLoginHref(sessionId)

  return (
    <aside
      className="guest-save-compact fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg"
      role="dialog"
      aria-labelledby="guest-save-heading"
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="guest-save-heading" className="text-base font-semibold">
              {atLimit ? "Guest turns used up" : "Save your story"}
            </h2>
            <p className="text-sm text-muted-foreground">{BODY}</p>
          </div>
          {!atLimit && onDismiss ? (
            <button type="button" className="min-h-11 shrink-0 px-2 text-sm underline" onClick={onDismiss}>
              Not now
            </button>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Link
            href={signupHref}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
          >
            Create free account
          </Link>
          <Link
            href={loginHref}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-border px-3 text-sm"
          >
            Log in
          </Link>
        </div>
      </div>
    </aside>
  )
}
