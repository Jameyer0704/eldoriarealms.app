"use client"

import { useEffect, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { Button } from "@/components/ui/button"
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
    if (reduced) return
    const t = window.setTimeout(() => {
      setShow(false)
      onDone?.()
    }, 1200)
    return () => window.clearTimeout(t)
  }, [active, reduced, onDone])

  if (!show) return null

  return (
    <div
      role="status"
      className={cn(
        "rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 mx-3 mt-2 shrink-0",
        !reduced && "motion-boss-intro",
      )}
    >
      <p className="text-xs uppercase tracking-[0.25em] text-destructive/90 mb-1">Boss encounter</p>
      <h2 className="font-display text-lg text-gilt">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground italic">{subtitle}</p>}
      <Button
        type="button"
        variant="outline"
        className="mt-3 min-h-11 w-full sm:w-auto"
        onClick={() => {
          setShow(false)
          onDone?.()
        }}
      >
        Continue
      </Button>
    </div>
  )
}