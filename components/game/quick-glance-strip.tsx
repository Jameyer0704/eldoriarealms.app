"use client"

import { useState } from "react"
import type { QuickGlanceModel } from "@/lib/game/quick-glance"
import { navigateButtons } from "./command-form"

export function QuickGlanceStrip({
  model,
  disabled,
  onPrefill,
}: {
  model: QuickGlanceModel
  disabled?: boolean
  onPrefill: (prefill: string) => void
}) {
  const [open, setOpen] = useState(true)

  if (!model.quest && model.actions.length === 0) return null

  return (
    <section className="min-w-0 max-w-full overflow-x-hidden">
      <button
        type="button"
        className="min-h-[44px] w-full text-left text-base font-display tracking-wide"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Quick glance
      </button>
      {open ? (
        <div className="mt-1 space-y-2">
          {model.quest ? (
            <p className="min-w-0 break-words text-base text-muted-foreground">{model.quest.line}</p>
          ) : null}
          {model.actions.length > 0 ? (
            <div role="group" aria-label="Prepare an action" onKeyDown={event => navigateButtons(event)}
              className="flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
              {model.actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={disabled}
                  className="min-h-[44px] shrink-0 rounded-full border border-border px-3 text-base"
                  onClick={() => onPrefill(action.prefill)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
