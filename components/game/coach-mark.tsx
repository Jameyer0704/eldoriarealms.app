"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  COACH_MARKS,
  COACH_REPLAY_EVENT,
  coachStorageKey,
  type CoachMarkId,
} from "@/lib/game/coach-marks"

export function CoachMark({
  markId,
  id,
  focusOnOpen = false,
  onDismiss,
}: {
  markId: CoachMarkId
  id?: string
  focusOnOpen?: boolean
  onDismiss?: () => void
}) {
  const copy = COACH_MARKS[markId]
  const [visible, setVisible] = useState(focusOnOpen)
  const card = useRef<HTMLDivElement>(null)
  const title = useId()
  const body = useId()

  // Only an explicit help request should move focus away from the current task.
  useEffect(() => {
    if (!visible || !focusOnOpen) return
    card.current?.focus()
    card.current?.scrollIntoView?.({ block: "nearest" })
  }, [visible, focusOnOpen])

  useEffect(() => {
    const dismissed = () => {
      try {
        return !!localStorage.getItem(coachStorageKey(markId))
      } catch {
        return false
      }
    }
    if (!dismissed()) setVisible(true)

    const onReplay = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: CoachMarkId }>).detail
      if (!detail || detail.id !== markId) return
      try {
        localStorage.removeItem(coachStorageKey(markId))
      } catch {
        /* ignore */
      }
      setVisible(true)
    }

    window.addEventListener(COACH_REPLAY_EVENT, onReplay)
    return () => window.removeEventListener(COACH_REPLAY_EVENT, onReplay)
  }, [markId])

  if (!visible) return null

  const dismiss = () => {
    try {
      localStorage.setItem(coachStorageKey(markId), "1")
    } catch {
      /* private mode — hide for this view */
    }
    setVisible(false)
    onDismiss?.()
  }

  return (
    <div
      ref={card}
      id={id}
      role={focusOnOpen ? "region" : "status"}
      tabIndex={focusOnOpen ? -1 : undefined}
      aria-labelledby={title}
      aria-describedby={body}
      className="mx-0 mt-2 scroll-my-3 rounded-xl border border-primary/60 bg-card p-3 text-card-foreground focus:outline-2 focus:outline-offset-2 focus:outline-primary"
    >
      <p id={title} className="text-sm font-semibold">{copy.title}</p>
      <p id={body} className="text-sm leading-relaxed mt-1">{copy.body}</p>
      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 min-w-11"
          onClick={dismiss}
        >
          Got it
        </Button>
      </div>
    </div>
  )
}
