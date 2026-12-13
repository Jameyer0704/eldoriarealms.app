"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  COACH_MARKS,
  COACH_REPLAY_EVENT,
  coachStorageKey,
  type CoachMarkId,
} from "@/lib/game/coach-marks"

export function CoachMark({ markId }: { markId: CoachMarkId }) {
  const copy = COACH_MARKS[markId]
  const [visible, setVisible] = useState(false)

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
  }

  return (
    <div
      role="status"
      className="mx-0 mt-2 rounded-xl border border-primary/35 bg-card/80 p-3"
    >
      <p className="text-sm font-semibold">{copy.title}</p>
      <p className="text-sm leading-relaxed mt-1">{copy.body}</p>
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