"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <div className={cn(!reduced && "motion-page-enter", className)}>
      {children}
    </div>
  )
}