"use client"

import Image from "next/image"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { ArchetypeSigil } from "@/components/character/archetype-sigil"
import { AmbientParticles } from "@/components/motion/ambient-particles"
import { ArtKenBurns } from "@/components/motion/art-ken-burns"
import { sceneArtKeyFromLocation } from "@/lib/game/scene-location"

function particleVariantForRegion(regionSlug: string): "embers" | "petals" | "motes" {
  if (/ember|sunfire|forge|ash/i.test(regionSlug)) return "embers"
  if (/silk|garden|river|vale/i.test(regionSlug)) return "petals"
  return "motes"
}

export function SceneHeaderArt({
  regionSlug,
  locationLabel,
  hero,
}: {
  regionSlug: string
  locationLabel: string
  hero?: {
    name: string
    portraitUrl?: string | null
    archetypeId?: string | null
    /** Appearance summary for portrait `alt` only — never shown on screen. */
    portraitAltDetail?: string | null
  }
}) {
  const archetypeKey = hero?.archetypeId ? `archetype.${hero.archetypeId}` : null
  const portraitAlt = hero
    ? hero.portraitAltDetail
      ? `${hero.name} — ${hero.portraitAltDetail}`
      : hero.name
    : "Hero"

  return (
    <div className="story-scene-cinematic relative w-[calc(100%+1.5rem)] sm:w-[calc(100%+2rem)] -mx-3 sm:-mx-4 mb-3 aspect-[2.35/1] max-h-[9.5rem] sm:max-h-[13.5rem] bg-[oklch(0.12_0.012_55)]">
      <ArtKenBurns className="absolute inset-0">
        <CachedArtImage
          assetKey={sceneArtKeyFromLocation(locationLabel)}
          alt={`${locationLabel} — Eldoria`}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 560px"
          framing="face"
          objectPosition="50% 18%"
          className="object-cover object-top"
          fallbackSrc="/images/hero-desktop-16x9.jpg"
        />
      </ArtKenBurns>
      <AmbientParticles variant={particleVariantForRegion(regionSlug)} density={12} />
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.09_0.01_55/0.92)] via-[oklch(0.09_0.01_55/0.25)] to-[oklch(0.09_0.01_55/0.35)]" />
      <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_50%_100%,transparent_40%,oklch(0.04_0.01_55/0.55)_100%)]" />

      <div className="absolute bottom-0 inset-x-0 px-3 pb-2.5 pt-8 flex flex-col gap-1 min-w-0">
        {hero && (hero.portraitUrl || archetypeKey) ? (
          <div className="flex items-center gap-2 max-w-full min-w-0">
            <div className="relative size-9 rounded-full overflow-hidden border border-[#d48a96]/50 shrink-0 bg-[oklch(0.3_0.045_345)]">
              {hero.portraitUrl ? (
                <Image
                  src={hero.portraitUrl}
                  alt={portraitAlt}
                  fill
                  sizes="36px"
                  className="object-cover object-top"
                  unoptimized
                />
              ) : archetypeKey && hero.archetypeId ? (
                <>
                  <ArchetypeSigil archetypeId={hero.archetypeId} compact className="absolute inset-0" />
                  <CachedArtImage
                    assetKey={archetypeKey}
                    alt={portraitAlt}
                    fill
                    sizes="36px"
                    framing="face"
                    className="object-cover object-top relative z-[1]"
                    placeholder={<ArchetypeSigil archetypeId={hero.archetypeId} compact />}
                  />
                </>
              ) : null}
            </div>
          </div>
        ) : null}
        <div className="min-w-0">
          <p className="font-display text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-primary">
            Now playing
          </p>
          <h3 className="font-display text-lg sm:text-xl text-foreground drop-shadow-[0_2px_16px_oklch(0.05_0.01_55/0.9)] line-clamp-1">
            {locationLabel}
          </h3>
        </div>
      </div>
    </div>
  )
}