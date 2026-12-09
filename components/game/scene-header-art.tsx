"use client"

import { CachedArtImage } from "@/components/art/cached-art-image"

export function SceneHeaderArt({ regionSlug, locationLabel }: { regionSlug: string; locationLabel: string }) {
  return (
    <div className="relative w-full h-36 sm:h-44 -mx-3 sm:-mx-4 mb-4 overflow-hidden rounded-xl border border-primary/20 shadow-[0_8px_32px_oklch(0.09_0.01_55/0.45)]">
      <CachedArtImage
        assetKey={`region.${regionSlug}`}
        alt={`${locationLabel} — Eldoria`}
        fill
        className="object-cover scale-105"
        fallbackSrc="/images/world-map.png"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.09_0.01_55/0.85)] via-transparent to-transparent" />
      <div className="absolute bottom-3 left-4 right-4">
        <p className="font-display text-sm tracking-[0.18em] uppercase text-gold-bright/90">Scene</p>
        <h3 className="font-display text-xl text-foreground drop-shadow-md">{locationLabel}</h3>
      </div>
    </div>
  )
}