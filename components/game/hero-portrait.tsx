"use client"

import Image from "next/image"
import { User } from "lucide-react"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { characterMetaFromConditions, type CharacterMeta } from "@/lib/game/character-meta"
import type { Player } from "@/lib/types"
import { cn } from "@/lib/utils"

export function heroPortraitAssetKey(meta: CharacterMeta | null): string | null {
  if (meta?.archetypeId) return `archetype.${meta.archetypeId}`
  const t = meta?.archetypeTitle?.toLowerCase() ?? ""
  if (t.includes("knight")) return "archetype.knight"
  if (t.includes("scholar")) return "archetype.scholar"
  if (t.includes("shadow")) return "archetype.shadow"
  if (t.includes("wanderer")) return "archetype.wanderer"
  if (t.includes("devoted")) return "archetype.devoted"
  if (t.includes("enchant")) return "archetype.enchantress"
  return "archetype.wanderer"
}

export function HeroPortrait({
  player,
  className,
  size = 40,
}: {
  player: Player
  className?: string
  size?: number
}) {
  const meta = characterMetaFromConditions(player.conditions)
  const assetKey = heroPortraitAssetKey(meta)

  if (meta?.portraitUrl) {
    return (
      <div
        className={cn("relative overflow-hidden rounded-full border border-primary/30 shrink-0", className)}
        style={{ width: size, height: size }}
      >
        <Image
          src={meta.portraitUrl}
          alt={player.character_name ?? "Hero"}
          fill
          sizes={`${size}px`}
          className="object-cover object-top"
          unoptimized
        />
      </div>
    )
  }

  if (assetKey) {
    return (
      <div
        className={cn("relative overflow-hidden rounded-full border border-primary/30 shrink-0", className)}
        style={{ width: size, height: size }}
      >
        <CachedArtImage
          assetKey={assetKey}
          alt={player.character_name ?? "Hero"}
          fill
          sizes={`${size}px`}
          framing="face"
          className="object-cover object-top"
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        "rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center shrink-0",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <User className="text-primary/70" style={{ width: size * 0.45, height: size * 0.45 }} />
    </div>
  )
}