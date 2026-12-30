"use client"

import { useId, useState } from "react"
import { witnessInterlude } from "@/lib/game/witness-interlude"
import type { TideSave } from "@/lib/game/tideglass"

export function WitnessInterlude({ save }: { save: TideSave }) {
  const scene = witnessInterlude(save)
  const [selected, select] = useState<string>()
  const answerId = useId()
  if (!scene) return null
  const reply = scene.choices.find((choice) => choice.label === selected)?.reply

  return (
    <details className="mb-4 rounded-xl border border-amber-100/30 bg-[#262334] px-4 text-stone-100">
      <summary className="min-h-12 cursor-pointer py-3 text-amber-200 focus-visible:outline-2 focus-visible:outline-teal-200">
        A folded corner · {scene.name}
      </summary>
      <div className="space-y-3 pb-4">
        <p className="text-sm leading-relaxed text-teal-100">
          Two answers lie in the folds of the morning letter. Read either or both for free.
        </p>
        <blockquote className="font-display text-lg leading-relaxed">{scene.line}</blockquote>
        <div className="grid gap-2" role="group" aria-label="Unfold a reply">
          {scene.choices.map(({ label }) => (
            <button
              key={label}
              data-reply={label}
              type="button"
              aria-pressed={selected === label}
              aria-controls={answerId}
              onClick={() => select(label)}
              className="min-h-12 rounded-lg border border-teal-100/40 px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 aria-pressed:border-amber-200 aria-pressed:bg-amber-100/15 aria-pressed:text-amber-100"
            >
              {label}
            </button>
          ))}
        </div>
        <p
          id={answerId}
          role="status"
          aria-atomic="true"
          className="border-l-2 border-amber-200/60 pl-3 text-base leading-relaxed empty:sr-only"
        >
          {reply}
        </p>
      </div>
    </details>
  )
}
