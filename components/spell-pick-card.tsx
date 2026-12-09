"use client"

import { Check, Eye, Flame, Heart, Moon, Shield, Sparkles, Sun, Wand2, Zap } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { DndTerm } from "@/components/dnd-term"
import type { SpellPickInfo, SpellIconKind } from "@/lib/game/spell-picks"

const ICONS: Record<SpellIconKind, LucideIcon> = {
  sparkles: Sparkles,
  flame: Flame,
  heart: Heart,
  shield: Shield,
  zap: Zap,
  eye: Eye,
  moon: Moon,
  sun: Sun,
  wand: Wand2,
}

interface SpellPickCardProps {
  name: string
  info: SpellPickInfo
  selected: boolean
  disabled?: boolean
  onToggle: () => void
}

export function SpellPickCard({ name, info, selected, disabled, onToggle }: SpellPickCardProps) {
  const Icon = ICONS[info.icon] ?? Wand2

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        "w-full p-3 rounded-xl border text-left transition-all flex gap-3",
        selected ? "border-primary bg-primary/10 ring-2 ring-primary/40" : "border-border hover:border-primary/40",
        disabled && !selected && "opacity-50 cursor-not-allowed",
      )}
    >
      <div
        className={cn(
          "size-10 rounded-lg flex items-center justify-center shrink-0",
          selected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {selected && <Check className="size-4 text-primary shrink-0" />}
          <span className="font-medium text-sm">{name}</span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground ml-auto">
            <DndTerm term={info.levelLabel === "Cantrip" ? "Cantrip" : "1st level"}>{info.levelLabel}</DndTerm>
          </span>
        </div>
        <p className="text-xs text-foreground/90 mt-1 leading-snug">{info.tagline}</p>
        <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
          <span className="font-medium text-primary/80">When: </span>
          {info.when}
        </p>
      </div>
    </button>
  )
}