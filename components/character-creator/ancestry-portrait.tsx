"use client"

import Image from "next/image"
import { useState } from "react"
import type { CharacterRace } from "@/lib/types"
import { creatorV1AncestryCardSrc, creatorV1PortraitPlaceholderSrc } from "@/lib/character-creator/creator-v1-art"
import { cn } from "@/lib/utils"

export function AncestryPortrait({
  race,
  className,
}: {
  race: CharacterRace
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const src = failed ? creatorV1PortraitPlaceholderSrc() : creatorV1AncestryCardSrc(race)

  return (
    <figure
      aria-label={`${race} ancestry portrait`}
      className={cn(
        "overflow-hidden rounded-2xl border border-primary/25 bg-card/40",
        className,
      )}
    >
      <Image
        src={src}
        alt={`${race} ancestry`}
        width={480}
        height={640}
        className="aspect-[3/4] h-auto w-full object-cover object-top"
        onError={() => setFailed(true)}
      />
    </figure>
  )
}
