"use client"

import { useState } from "react"
import { MarketLights } from "./market-lights"
import { HarborSignal } from "./harbor-signal"
import { SignalSkiff } from "./signal-skiff"
import { harborDraft } from "@/lib/game/harbor-draft"
import {
  nightMarketOutcome,
  nightMarketScene,
  type FinchPath,
  type MarketChoice,
} from "@/lib/game/night-market"

export function NightMarket({
  path,
  onReturn,
  blocked,
  draft,
  answered = false,
}: {
  path: FinchPath
  onReturn: () => void
  blocked: boolean
  answered?: boolean
  draft: (text: string) => void
}) {
  const scene = nightMarketScene(path)
  const [choice, setChoice] = useState<MarketChoice>()
  const [solved, setSolved] = useState(false)

  return (
    <section
      aria-label="Night market"
      className="mx-auto mt-2 w-full min-w-0 max-w-2xl overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-950/90 text-stone-100 shadow-xl"
    >
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-sky-950 via-slate-900 to-amber-950 p-3">
        <MarketLights path={path} />
        <h2 className="mt-2 text-xl font-semibold text-amber-50 sm:text-2xl">{scene.place}</h2>
      </div>
      <div className="space-y-4 p-3 sm:p-4">
        <small>
          {answered
            ? "Replay the signal here. Your first answer stays in the journal."
            : "Explore both answers freely. Only a confirmed follow-up changes the harbor."}
        </small>
        <p className="leading-relaxed text-stone-200">{scene.detail}</p>
        <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
          <p className="text-sm font-semibold text-amber-100">{scene.npc}</p>
          <p className="mt-2 leading-relaxed text-stone-200">{scene.greeting}</p>
        </div>
        <div
          className="grid gap-3"
          role="group"
          aria-label="Choose how to spend a moment at the night market"
        >
          {scene.choices.map((option) => (
            <button
              key={option.id}
              data-reply={option.label}
              type="button"
              aria-pressed={choice === option.id}
              onClick={() => {
                if (choice !== option.id) setSolved(false)
                setChoice(option.id)
              }}
              className="min-h-11 rounded-xl border border-amber-200/35 bg-white/[.04] p-4 text-left transition-colors aria-pressed:bg-amber-100/15 hover:border-amber-200/70 hover:bg-amber-100/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 motion-reduce:transition-none"
            >
              <span className="block font-semibold text-amber-50">{option.label}</span>
              <span className="mt-1 block text-sm leading-relaxed text-stone-300">
                {option.stake}
              </span>
            </button>
          ))}
        </div>
        <div role="status" aria-live="polite">
          {choice && (
            <div className="rounded-xl border-l-2 border-amber-300 bg-amber-100/[.06] p-4">
              <p className="leading-relaxed text-stone-100">{nightMarketOutcome(path, choice)}</p>
            </div>
          )}
        </div>
        {choice && <HarborSignal path={path} choice={choice} onSolved={setSolved} />}
        {choice && solved && (
          <section className="grid gap-3" aria-label="Beyond the market">
            <SignalSkiff path={path} />
            {!answered && (
              <button
                type="button"
                disabled={blocked}
                className="w-full"
                data-reply="Preview a follow-up"
                onClick={() => draft(harborDraft(path, choice))}
              >
                <strong>Preview a follow-up</strong>
                {harborDraft(path, choice)}
                <small>
                  {blocked
                    ? "Finish the turn or clear your current draft first."
                    : "Send unchanged to save this route after the reply. Only sending uses a turn."}
                </small>
              </button>
            )}
          </section>
        )}
        <button
          type="button"
          data-reply=""
          onClick={onReturn}
          className="min-h-11 rounded-lg px-3 py-2 font-medium text-amber-200 underline decoration-amber-200/50 underline-offset-4 hover:text-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
        >
          Return to the story
        </button>
      </div>
    </section>
  )
}
