"use client"

import Image from "next/image"
import { useState } from "react"
import type { CharacterRace } from "@/lib/types"
import { RaceAbilityBonusLine } from "@/components/character-creator/race-ability-bonus-line"
import { creatorV1AncestryCardSrc } from "@/lib/character-creator/creator-v1-art"
import { cn } from "@/lib/utils"

export function AncestryRaceCard({
  race,
  description,
  selected,
  onSelect,
}: {
  race: CharacterRace
  description?: string
  selected: boolean
  onSelect: () => void
}) {
  const [artFailed, setArtFailed] = useState(false)
  const src = creatorV1AncestryCardSrc(race)

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "min-h-11 w-full overflow-hidden rounded-xl border text-left transition-all",
        selected
          ? "border-primary bg-primary/10 ring-2 ring-primary"
          : "border-border hover:border-primary/50 hover:bg-muted/50",
      )}
    >
      <div className="relative aspect-[3/4] w-full bg-muted/40">
        {!artFailed ? (
          <Image
            src={src}
            alt=""
            width={480}
            height={640}
            loading="lazy"
            className="h-full w-full object-cover object-top"
            onError={() => setArtFailed(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center px-2 text-sm text-muted-foreground">{race}</div>
        )}
        <div
          className="absolute inset-x-0 bottom-0 flex min-h-[28%] flex-col justify-end bg-gradient-to-t from-[#120a18]/92 via-[#120a18]/55 to-transparent p-2 pt-6"
          aria-hidden={artFailed}
        >
          <div className="text-sm font-semibold text-[#f5ebe0]">{race}</div>
          <RaceAbilityBonusLine race={race} className="mt-0.5 block text-[#e8c9a0]" />
        </div>
      </div>
      {description ? (
        <p className="line-clamp-2 px-2 py-2 text-[11px] leading-snug text-muted-foreground">{description}</p>
      ) : null}
    </button>
  )
}