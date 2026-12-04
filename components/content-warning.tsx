"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, X } from "lucide-react"
import { Button } from "@/components/ui/button"

const DISMISS_KEY = "eldoria_content_warning_dismissed"

/**
 * Brief, dismissible content-warning notice for the lobby. Eldoria has an
 * optional 21+ Mature Mode, so we surface a clear advisory on entry. Dismissal
 * is remembered in localStorage so returning players aren't nagged. Styled with
 * the grimoire design tokens to match the surrounding lobby.
 */
export function ContentWarning() {
  // Start hidden to avoid a flash before we can read localStorage on the client.
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    if (!localStorage.getItem(DISMISS_KEY)) {
      setVisible(true)
    }
  }, [])

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "true")
    } catch {
      // Private mode / storage disabled — dismissing for the session is fine.
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="note"
      aria-label="Content advisory"
      className="rounded-lg border border-amber-500/30 bg-[oklch(0.18_0.03_75/0.55)] px-3.5 py-3 flex items-start gap-3 reveal"
    >
      <AlertTriangle className="size-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0 text-xs leading-relaxed text-foreground/80">
        <span className="font-display tracking-wide text-amber-300/90">Content advisory.</span>{" "}
        Eldoria is an AI-driven fantasy RPG featuring combat, peril, and dark themes. An optional{" "}
        <span className="text-amber-300/90">21+ Mature Mode</span> is opt-in explicit romance
        between consenting adults and requires age verification. Stories are AI-generated and may be unpredictable.
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={dismiss}
        className="size-6 shrink-0 -mt-0.5 -mr-1 text-muted-foreground hover:text-foreground"
        aria-label="Dismiss content advisory"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}
