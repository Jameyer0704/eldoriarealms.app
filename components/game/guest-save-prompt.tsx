"use client"

import Link from "next/link"
import { saveStoryLoginHref, saveStorySignupHref } from "@/lib/game/save-story"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { guestSavePromptLimitCopy } from "@/lib/game/guest-limit-copy"

type Props = {
  sessionId: string
  guestTurnsUsed: number
  dismissed: boolean
  onDismiss?: () => void
}

const BODY = guestSavePromptLimitCopy()

export function GuestSavePrompt({ sessionId, guestTurnsUsed, dismissed, onDismiss }: Props) {
  const atLimit = guestTurnsUsed >= GUEST_TURN_CAP
  const showFromTurnThree = guestTurnsUsed >= GUEST_TURN_CAP - 1
  if (!showFromTurnThree) return null
  if (dismissed && !atLimit) return null

  const signupHref = saveStorySignupHref(sessionId)
  const loginHref = saveStoryLoginHref(sessionId)

  return (
    <aside
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg"
      role="dialog"
      aria-labelledby="guest-save-heading"
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="guest-save-heading" className="text-lg font-semibold">
              Save your story
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{BODY}</p>
          </div>
          {!atLimit && onDismiss ? (
            <button type="button" className="min-h-11 shrink-0 px-2 text-sm underline" onClick={onDismiss}>
              Not now
            </button>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={signupHref}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-md bg-primary px-4 text-base font-medium text-primary-foreground"
          >
            Create free account
          </Link>
          <Link
            href={loginHref}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-md border border-border px-4 text-base"
          >
            Log in
          </Link>
        </div>
      </div>
    </aside>
  )
}