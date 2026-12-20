"use client"

import { useEffect } from "react"
import type { D20BannerModel } from "@/lib/game/dice-summary"
import { PaintedDie } from "@/components/game/painted-die"
import { DndTerm } from "@/components/dnd-term"

const AUTO_DISMISS_MS = 14_000

export function D20RollBanner({ model, onDismiss }: { model: D20BannerModel; onDismiss: () => void }) {
  const signature = `${model.natural}:${model.total}:${model.dc}:${model.skill}`

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(), AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [signature, onDismiss])

  const outcomeLabel =
    model.outcome === "success" ? "Success" : model.outcome === "fail" ? "Failure" : null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={model.aria}
      data-testid="d20-roll-banner"
      className="max-w-3xl mx-auto w-full min-w-0 mb-2 rounded-xl border border-chart-3/30 bg-chart-3/10 px-3 py-2 text-sm"
    >
      <p className="flex flex-wrap items-center gap-1 font-medium">
        <PaintedDie size={20} />
        <span>
          Natural {model.natural}
          {model.modifier >= 0 ? " + " : " − "}
          <DndTerm term="modifier">{Math.abs(model.modifier)}</DndTerm>
          {` = ${model.total}`}
          {model.dc != null ? (
            <>
              {" vs "}
              <DndTerm term="DC">DC {model.dc}</DndTerm>
            </>
          ) : null}
          {model.skill ? ` · ${model.skill}` : ""}
          {outcomeLabel ? ` · ${outcomeLabel}` : ""}
        </span>
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {model.mode === "advantage" ? (
          <span className="rounded-full border border-primary/30 px-2 py-1 text-xs">Advantage</span>
        ) : null}
        {model.mode === "disadvantage" ? (
          <span className="rounded-full border border-primary/30 px-2 py-1 text-xs">Disadvantage</span>
        ) : null}
        <button type="button" className="min-h-11 min-w-11 px-3 text-sm" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  )
}