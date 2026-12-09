"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"
import { Sparkles, Star } from "lucide-react"

interface CelebrationBurstProps {
  variant: "level_up" | "quest_complete"
  label: string
  show: boolean
}

export function CelebrationBurst({ variant, label, show }: CelebrationBurstProps) {
  const reduced = useReducedMotion()
  if (!show) return null

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-xl border text-sm",
        variant === "level_up" && "border-accent/40 bg-accent/10 text-accent",
        variant === "quest_complete" && "border-primary/40 bg-primary/10 text-primary",
        !reduced && "motion-celebration",
      )}
      role="status"
    >
      {variant === "level_up" ? <Star className="size-4" /> : <Sparkles className="size-4" />}
      <span className="font-display tracking-wide">{label}</span>
    </div>
  )
}