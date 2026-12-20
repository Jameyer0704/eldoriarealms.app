"use client"

import Image from "next/image"
import { useState } from "react"
import { WorldItem } from "@/components/game/world-props"
import {
  archetypeIdToPresetThumbId,
  creatorV1PresetThumbSrc,
} from "@/lib/character-creator/creator-v1-art"
import { cn } from "@/lib/utils"

const relics: Record<string, string> = {
  enchantress: "Staff",
  "tide-sorceress": "Staff",
  scholar: "Spellbook",
  "star-archivist": "Spellbook",
  shadow: "Dagger",
  "quiet-knife": "Dagger",
  knight: "Shield",
  "lantern-knight": "Shield",
  wanderer: "Bow",
  "briar-ranger": "Bow",
  devoted: "Healing Potion",
  "hearth-cleric": "Healing Potion",
}

export function ArchetypePresetThumb({ id, size = 56 }: { id: string; size?: number }) {
  const presetId = archetypeIdToPresetThumbId(id)
  const [artFailed, setArtFailed] = useState(false)
  const relic = Object.hasOwn(relics, id) ? relics[id]! : "Travel Pack"

  const showArt = presetId && !artFailed

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative shrink-0 inline-grid place-items-center overflow-hidden rounded-lg border border-[#bc9565]/65 bg-[#211a2a]",
      )}
      style={{ width: size, height: size }}
    >
      {showArt ? (
        <Image
          src={creatorV1PresetThumbSrc(presetId)}
          alt=""
          width={256}
          height={256}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setArtFailed(true)}
        />
      ) : (
        <WorldItem name={relic} size={size} />
      )}
    </span>
  )
}