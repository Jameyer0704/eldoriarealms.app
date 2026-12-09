"use client"

import { Coins } from "lucide-react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export type ItemRarity = "common" | "uncommon" | "rare" | "epic" | "legendary"

export function parseLootRarity(message: string): ItemRarity | null {
  const lower = message.toLowerCase()
  for (const tier of ["legendary", "epic", "rare", "uncommon", "common"] as const) {
    if (lower.includes(tier)) return tier
  }
  return null
}

export function LootReveal({ message, createdAt }: { message: string; createdAt: string }) {
  const reduced = useReducedMotion()
  const rarity = parseLootRarity(message)

  return (
    <div
      className={cn(
        "my-3 rounded-xl border px-4 py-3 flex gap-3 items-start",
        "bg-primary/[0.06] border-primary/25",
        rarity && `motion-rarity-${rarity}`,
        !reduced && "motion-loot-reveal",
      )}
    >
      <div className="size-10 rounded-lg border border-primary/30 flex items-center justify-center shrink-0 bg-card/60">
        <Coins className="size-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-display uppercase tracking-wider text-primary/90 mb-1">Loot</p>
        <p className="text-sm text-foreground leading-relaxed">{message}</p>
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0">
        {new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  )
}