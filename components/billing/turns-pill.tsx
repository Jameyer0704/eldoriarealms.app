"use client"

import { Flame } from "lucide-react"
import { cn } from "@/lib/utils"

function compactTurnsLabel(label: string): string {
  if (/unlimited/i.test(label)) return /^party\b/i.test(label) ? "Party ∞" : "∞"
  const match = label.match(/(\d+)\s*\/\s*(\d+)/)
  if (!match) return label
  return `${/^party\b/i.test(label) ? "P " : ""}${match[1]}/${match[2]}`
}

export function TurnsPill({
  label,
  exhausted,
  onClick,
}: {
  label: string
  exhausted?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center gap-1 rounded-md border px-1.5 py-2 text-[10px] font-medium transition-colors sm:px-2 sm:text-xs",
        exhausted
          ? "border-amber-500/50 bg-amber-500/10 text-amber-200"
          : "border-primary/25 bg-primary/5 text-muted-foreground hover:text-primary",
      )}
    >
      <Flame className="size-3 text-primary" />
      <span className="sm:hidden">{compactTurnsLabel(label)}</span>
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
