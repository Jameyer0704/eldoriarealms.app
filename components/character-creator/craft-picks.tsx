"use client"

import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export function ChipGrid({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div>
      <p className="mb-2 text-base text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function SelectChip({
  pressed,
  onClick,
  children,
  className,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border px-3 text-base transition-colors",
        pressed ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40",
        className,
      )}
    >
      {children}
    </button>
  )
}

export function CatalogPick<T extends string>({
  title,
  rows,
  selected,
  onPick,
}: {
  title: string
  rows: readonly { id: T; line: string }[]
  selected: T
  onPick: (id: T) => void
}) {
  return (
    <div>
      <p className="mb-2 text-base text-muted-foreground">{title}</p>
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          aria-pressed={selected === row.id}
          className={cn(
            "mb-2 min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base",
            selected === row.id ? "border-primary bg-primary/10" : "border-border",
          )}
          onClick={() => onPick(row.id)}
        >
          {row.line}
        </button>
      ))}
    </div>
  )
}