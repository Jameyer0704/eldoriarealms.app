"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, X } from "lucide-react"
import { Button } from "@/components/ui/button"

const DISMISS_KEY = "eldoria_content_warning_dismissed"

/**
 * Brief, dismissible content-warning notice for the lobby.
 */
export function ContentWarning() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      if (!localStorage.getItem(DISMISS_KEY)) setVisible(true)
    } catch {
      setVisible(true)
    }
  }, [])

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "true")
    } catch {
      /* Private mode / storage disabled — dismissing for the session is fine. */
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="note"
      aria-label="Content advisory"
      className="rounded-lg border border-amber-500/30 bg-[oklch(0.18_0.03_75/0.55)] px-3.5 py-3 flex items-start gap-3"
    >
      <AlertTriangle className="size-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0 text-xs leading-relaxed text-foreground/80">
        <span className="font-display tracking-wide text-amber-300/90">Content advisory.</span>{" "}
        Eldoria is a fantasy story with combat, peril, and dark themes. Stories are written by AI and can surprise you.
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={dismiss}
        className="min-h-11 min-w-11 size-11 shrink-0 -mt-0.5 -mr-1 text-muted-foreground hover:text-foreground"
        aria-label="Dismiss content advisory"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}