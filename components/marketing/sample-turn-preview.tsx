"use client"

import { useState } from "react"
import Link from "next/link"
import {
  SAMPLE_TURN_PREVIEW,
  sampleChoiceById,
} from "@/lib/marketing/sample-chronicle"

export function SampleTurnPreview({
  onSelectScenario,
}: {
  onSelectScenario?: (scenarioId: string) => void
}) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  const choice = sampleChoiceById(chosenId)

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-2xl border border-primary/20 bg-[oklch(0.15_0.014_55/0.55)] p-4 space-y-4">
      <div>
        {/* Preview a turn in Eldoria */}
        <p className="eyebrow text-[11px]">{SAMPLE_TURN_PREVIEW.kicker}</p>
        <p className="text-sm text-foreground/95 leading-relaxed mt-2 break-words">{SAMPLE_TURN_PREVIEW.scene}</p>
      </div>

      {!choice ? (
        <div className="flex flex-col gap-2">
          {SAMPLE_TURN_PREVIEW.choices.map((row) => (
            <button
              key={row.id}
              type="button"
              className="min-h-[44px] w-full whitespace-normal text-base rounded-xl border border-primary/25 bg-background/40 px-4 py-2 hover:border-primary/45"
              onClick={() => setChosenId(row.id)}
            >
              <span className="block text-sm text-primary">{row.label}</span>
              {row.id === "bold" ? "Take a lantern into the yard" : row.id === "clever" ? "Watch the door in the glass" : "Ask Kael about the cider"}
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-chart-3/40 bg-chart-3/15 px-3 py-1.5 text-sm font-medium">
              d20 · {choice.roll.natural} + {choice.roll.modifier} = {choice.roll.total}
            </span>
            <span className="text-sm font-medium">Success</span>
          </div>
          <p className="text-sm text-foreground/95 leading-relaxed break-words">{choice.outcome}</p>
          <button
            type="button"
            className="min-h-[44px] w-full whitespace-normal rounded-xl border border-dashed border-primary/30 text-base text-primary hover:bg-primary/5"
            onClick={() => setChosenId(null)}
          >
            Try another choice
          </button>
        </div>
      )}

      <Link
        href={`/?scenario=${SAMPLE_TURN_PREVIEW.scenarioId}`}
        className="inline-flex min-h-[44px] w-full items-center justify-center whitespace-normal break-words rounded-xl btn-ember border-0 px-4 py-2 text-base font-display tracking-wide text-center"
        onClick={(event) => {
          if (!onSelectScenario || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          onSelectScenario(SAMPLE_TURN_PREVIEW.scenarioId)
        }}
      >
        Play This Adventure Free
      </Link>
    </div>
  )
}