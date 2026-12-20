"use client"

import { useState } from "react"
import type { QuickGlanceModel } from "@/lib/game/quick-glance"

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
    <section data-quick-glance="" className="min-w-0 max-w-full overflow-x-hidden">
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
            <div className="flex min-w-0 max-w-full flex-wrap gap-2 pb-1 sm:flex-nowrap sm:overflow-x-auto">
              {model.actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={disabled}
                  className="min-h-[44px] min-w-11 max-w-full shrink-0 rounded-full border border-border px-3 text-base wrap-anywhere"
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
