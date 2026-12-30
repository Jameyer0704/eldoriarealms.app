"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import type { ChapterRecap } from "@/lib/game/chapter-recap"

function dismissKey(sessionId: string): string {
  return `eldoria_chapter_recap_dismissed:${sessionId}`
}

export function ChapterRecapCard({
  recap,
  onDismiss,
}: {
  recap: ChapterRecap
  onDismiss?: () => void
}) {
  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-primary/25 bg-primary/5 p-3">
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-display text-base break-words">Previously on Eldoria</p>
          <p className="text-base leading-snug break-words">{recap.where}</p>
          <p className="text-base leading-snug break-words">{recap.unfinished}</p>
          <p className="text-base leading-snug break-words">{recap.company}</p>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Dismiss chapter recap"
          >
            <X className="size-5" aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  )
}

function recapChipPlace(where: string): string {
  const match = where.match(/You are (?:in|heading to) (.+?)\.?$/)
  return (match?.[1] ?? where).replace(/\.$/, "").trim() || "Eldoria"
}

export function ChapterRecapBanner({
  sessionId,
  recap,
  visible,
}: {
  sessionId: string
  recap: ChapterRecap
  visible: boolean
}) {
  const [dismissed, setDismissed] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(dismissKey(sessionId)) === "1") setDismissed(true)
    } catch {
      /* storage unavailable */
    }
    setSessionReady(true)
  }, [sessionId])

  useEffect(() => {
    if (!visible || dismissed) return
    try {
      sessionStorage.setItem(dismissKey(sessionId), "1")
    } catch {
      /* best-effort */
    }
  }, [visible, dismissed, sessionId])

  if (!sessionReady || !visible || dismissed) return null

  const onDismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(dismissKey(sessionId), "1")
    } catch {
      /* best-effort */
    }
  }

  return (
    <div className="mx-3 mt-2 min-w-0 max-w-full overflow-x-hidden">
      <div className="flex max-h-14 min-w-0 items-center gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3">
        <p className="min-w-0 flex-1 truncate text-sm leading-snug">
          Previously · {recapChipPlace(recap.where)}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          aria-label="Dismiss chapter recap"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}