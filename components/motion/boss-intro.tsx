"use client"

import { useEffect, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

interface BossIntroProps {
  title: string
  subtitle?: string
  active: boolean
  onDone?: () => void
}

export function BossIntro({ title, subtitle, active, onDone }: BossIntroProps) {
  const reduced = useReducedMotion()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!active) {
      setShow(false)
      return
    }
    setShow(true)
    if (reduced) {
      onDone?.()
      return
    }
    const t = window.setTimeout(() => {
      setShow(false)
      onDone?.()
    }, 3200)
    return () => window.clearTimeout(t)
  }, [active, reduced, onDone])

  if (!show) return null

  return (
    <div
      className={cn(
        "fixed inset-0 z-[60] flex items-center justify-center px-6 bg-[oklch(0.06_0.01_55/0.88)] backdrop-blur-sm",
        !reduced && "motion-boss-intro",
      )}
      role="alert"
    >
      <div className="text-center max-w-md">
        <p className="text-xs uppercase tracking-[0.25em] text-destructive/90 mb-2">Boss encounter</p>
        <h2 className="font-display text-2xl sm:text-3xl text-gilt">{title}</h2>
        {subtitle && <p className="mt-2 text-sm text-muted-foreground italic">{subtitle}</p>}
      </div>
    </div>
  )
}