"use client"

import { Heart } from "lucide-react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export function AffectionPulse({
  active,
  delta,
  className,
}: {
  active?: boolean
  delta?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const show = active || (typeof delta === "number" && delta > 0)
  if (!show) return null
  const label = typeof delta === "number" && delta > 0 ? "Bond deepened" : "Growing affection"
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center text-chart-5",
        !reduced && "motion-heart-pulse",
        className,
      )}
      aria-label={label}
    >
      <Heart className="size-3.5 fill-current" />
    </span>
  )
}