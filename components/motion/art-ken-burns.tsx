"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

interface ArtKenBurnsProps {
  children: ReactNode
  className?: string
}

export function ArtKenBurns({ children, className }: ArtKenBurnsProps) {
  const reduced = useReducedMotion()
  return (
    <div className={cn("overflow-hidden relative", className)}>
      <div className={cn("absolute inset-0", !reduced && "motion-ken-burns-inner")}>{children}</div>
    </div>
  )
}