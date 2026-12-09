"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const STORAGE_KEY = "eldoria_tutorial_v1"

const STEPS = [
  {
    title: "Your story lives here",
    body: "Short scenes roll in like pages — tap a suggestion chip or type what you feel.",
  },
  {
    title: "Dice, made simple",
    body: "When luck matters, we roll for you and explain the result in plain English.",
  },
  {
    title: "Stats when you need them",
    body: "HP is always on top. Open the menu anytime for inventory, map, and spells.",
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
    step: step !== null ? STEPS[step] : null,
    next,
    dismiss,
  }
}

export function FirstGameTutorialBanner({
  active,
  step,
  onNext,
  onDismiss,
}: {
  active: boolean
  step: (typeof STEPS)[number] | null
  onNext: () => void
  onDismiss: () => void
}) {
  if (!active || !step) return null

  return (
    <div
      className={cn(
        "mx-3 mt-2 p-3 rounded-xl border border-primary/30 bg-primary/[0.07]",
        "animate-in fade-in slide-in-from-top-2 duration-300 shrink-0",
      )}
      role="status"
    >
      <p className="text-xs font-display tracking-wide text-primary uppercase">{step.title}</p>
      <p className="text-sm text-foreground/90 mt-1 leading-snug">{step.body}</p>
      <div className="flex gap-2 mt-2.5 justify-end">
        <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={onDismiss}>
          Skip
        </Button>
        <Button type="button" size="sm" className="h-8 text-xs font-display" onClick={onNext}>
          Next
        </Button>
      </div>
    </div>
  )
}