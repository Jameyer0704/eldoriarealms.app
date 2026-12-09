"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ListChecks, MessageSquareText, Dice6, ScrollText } from "lucide-react"

const STORAGE_KEY = "eldoria_game_guide_v2"

const STEPS = [
  {
    icon: ListChecks,
    title: "Tap a story choice",
    body: "After each scene, gold buttons appear under the story. Tap one to pick what happens next — no typing required.",
  },
  {
    icon: MessageSquareText,
    title: "Or type your own move",
    body: "Use the box at the bottom: describe what you do in plain English, then tap Send. The Dungeon Master reacts to anything you write.",
  },
  {
    icon: Dice6,
    title: "When dice matter",
    body: "If a roll is needed, a red banner appears. Open Dice from the menu (☰) and roll — we'll explain success or failure in the story.",
  },
  {
    icon: ScrollText,
    title: "Quests & character",
    body: "Tap ☰ on your phone (menu on desktop) for HP details, inventory, and the Quest log that tracks your goals.",
  },
] as const

export function useFirstGameTutorial() {
  const [step, setStep] = useState<number | null>(null)

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return
      setStep(0)
    } catch {
      /* ignore */
    }
  }, [])

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1")
    } catch {
      /* ignore */
    }
    setStep(null)
  }

  const next = () => {
    if (step === null || step >= STEPS.length - 1) {
      dismiss()
      return
    }
    setStep(step + 1)
  }

  return {
    active: step !== null,
    stepIndex: step ?? 0,
    stepCount: STEPS.length,
    step: step !== null ? STEPS[step] : null,
    next,
    dismiss,
  }
}

export function FirstGameTutorialBanner({
  active,
  step,
  stepIndex,
  stepCount,
  onNext,
  onDismiss,
}: {
  active: boolean
  step: (typeof STEPS)[number] | null
  stepIndex: number
  stepCount: number
  onNext: () => void
  onDismiss: () => void
}) {
  if (!active || !step) return null

  const Icon = step.icon

  return (
    <div
      className={cn(
        "mx-3 mt-2 p-3.5 sm:p-4 rounded-xl border border-primary/35 bg-gradient-to-b from-primary/[0.1] to-card/50",
        "animate-in fade-in slide-in-from-top-2 duration-300 shrink-0 shadow-[inset_0_1px_0_oklch(1_0_0/0.06)]",
      )}
      role="status"
    >
      <div className="flex gap-3">
        <div className="size-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
          <Icon className="size-5 text-primary" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-display tracking-[0.14em] uppercase text-primary/90">
            Quick guide · {stepIndex + 1} / {stepCount}
          </p>
          <p className="text-sm font-semibold text-foreground mt-0.5">{step.title}</p>
          <p className="text-sm text-foreground/85 mt-1 leading-relaxed">{step.body}</p>
        </div>
      </div>
      <div className="flex gap-2 mt-3 justify-end">
        <Button type="button" variant="ghost" size="sm" className="min-h-10 h-10 text-xs px-3" onClick={onDismiss}>
          Got it
        </Button>
        <Button type="button" size="sm" className="min-h-10 h-10 text-xs font-display px-4" onClick={onNext}>
          {stepIndex >= stepCount - 1 ? "Start playing" : "Next tip"}
        </Button>
      </div>
    </div>
  )
}