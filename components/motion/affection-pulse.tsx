"use client"

import { Heart } from "lucide-react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export function AffectionPulse({ active, className }: { active?: boolean; className?: string }) {
  const reduced = useReducedMotion()
  if (!active) return null
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center text-chart-5",
        !reduced && "motion-heart-pulse",
        className,
      )}
      aria-label="Growing affection"
    >
      <Heart className="size-3.5 fill-current" />
    </span>
  )
}