"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { X } from "lucide-react"
import {
  saveStoryLoginHref,
  saveStorySignupHref,
} from "@/lib/game/save-story"

function dismissKey(sessionId: string): string {
  return `eldoria_save_story_dismissed:${sessionId}`
}

export function SaveStoryBanner({
  sessionId,
  visible,
}: {
  sessionId: string
  visible: boolean
}) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(dismissKey(sessionId)) === "1") {
        setDismissed(true)
      }
    } catch {
      /* storage unavailable */
    }
  }, [sessionId])

  if (!visible || dismissed) return null

  const onDismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(dismissKey(sessionId), "1")
    } catch {
      /* best-effort */
    }
  }

  return (
    <div className="mx-3 mt-2 min-w-0 max-w-full overflow-x-hidden rounded-lg border border-primary/25 bg-primary/5 p-3">
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1 space-y-3">
          <p className="font-display text-base">Save your story</p>
          <p className="text-base text-muted-foreground leading-snug">
            Two turns in, this tale still lives on this guest play. An account keeps it on your login.
          </p>
          <Link
            href={saveStorySignupHref(sessionId)}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-md btn-ember border-0 text-base font-display"
          >
            Continue with Google / Sign Up
          </Link>
          <Link
            href={saveStoryLoginHref(sessionId)}
            className="inline-flex min-h-11 w-full items-center justify-center text-base text-primary hover:underline"
          >
            I already have an account
          </Link>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          aria-label="Dismiss save reminder"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}