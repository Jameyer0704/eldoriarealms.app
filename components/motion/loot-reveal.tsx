"use client"

import { WorldItem } from "@/components/game/world-props"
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
  // Match the inventory's sprite and tint using the item name without the
  // event's rarity prefix. Keep the full receipt readable for older saves.
  const items = message.replace(/^(?:very rare|legendary|epic|rare|uncommon|common)\s+/i, "")
    .split(/,\s+/, 4).filter(Boolean)

  return (
    <div
      className={cn(
        "my-3 rounded-xl border px-4 py-3 flex gap-3 items-start",
        "bg-primary/[0.06] border-primary/25",
        rarity && `motion-rarity-${rarity}`,
        !reduced && "motion-loot-reveal",
      )}
    >
      <div className="flex w-11 shrink-0 flex-col gap-1" aria-hidden>
        {items.map((name, index) => (
          <span key={index} className="grid size-11 place-items-center rounded-lg border border-primary/30 bg-card/60">
            <WorldItem name={name} size={36} />
          </span>
        ))}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-display uppercase tracking-wider text-primary/90 mb-1">Loot</p>
        <p className="break-words text-sm text-foreground leading-relaxed">{message}</p>
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0">
        {new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  )
}
