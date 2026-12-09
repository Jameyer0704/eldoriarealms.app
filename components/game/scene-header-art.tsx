"use client"

import { CachedArtImage } from "@/components/art/cached-art-image"
import { AmbientParticles } from "@/components/motion/ambient-particles"
import { ArtKenBurns } from "@/components/motion/art-ken-burns"
import { sceneArtKeyFromLocation } from "@/lib/game/scene-location"

function particleVariantForRegion(regionSlug: string): "embers" | "petals" | "motes" {
  if (/ember|sunfire|forge|ash/i.test(regionSlug)) return "embers"
  if (/silk|garden|river|vale/i.test(regionSlug)) return "petals"
  return "motes"
}

export function SceneHeaderArt({ regionSlug, locationLabel }: { regionSlug: string; locationLabel: string }) {
  return (
    <div className="motion-parallax-host relative w-full h-36 sm:h-44 -mx-3 sm:-mx-4 mb-4 overflow-hidden rounded-xl border border-primary/20 shadow-[0_8px_32px_oklch(0.09_0.01_55/0.45)]">
      <ArtKenBurns className="absolute inset-0 motion-parallax-layer">
        <CachedArtImage
          assetKey={sceneArtKeyFromLocation(locationLabel)}
          alt={`${locationLabel} — Eldoria`}
          fill
          className="object-cover"
          fallbackSrc="/api/art/location.rivervale"
        />
      </ArtKenBurns>
      <AmbientParticles variant={particleVariantForRegion(regionSlug)} density={10} />
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.09_0.01_55/0.85)] via-transparent to-transparent" />
      <div className="absolute bottom-3 left-4 right-4 motion-parallax-layer">
        <p className="font-display text-sm tracking-[0.18em] uppercase text-gold-bright/90">Scene</p>
        <h3 className="font-display text-xl text-foreground drop-shadow-md">{locationLabel}</h3>
      </div>
    </div>
  )
}