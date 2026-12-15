"use client"

import Image from "next/image"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { ArchetypeSigil } from "@/components/character/archetype-sigil"
import { sceneArtKeyFromLocation } from "@/lib/game/scene-location"
import play from "./play.module.css"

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
    <div className={play.scene}>
      {/sunken_court|lantern_quay|tideglass|llerivalen/i.test(regionSlug) ? (
        <Image
          src="/tidebound-small.webp"
          fill
          alt=""
          unoptimized
          loading="eager"
          className="object-cover object-[72%_33%]"
        />
      ) : (
        <CachedArtImage
          assetKey={sceneArtKeyFromLocation(locationLabel)}
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 736px"
          framing="face"
          objectPosition="50% 18%"
          className="object-cover object-top"
          fallbackSrc="/images/hero-desktop-16x9.jpg"
        />
      )}
      <div className={play.legend}>
        {hero && (hero.portraitUrl || archetypeKey) ? (
          <div className="flex items-center gap-2 max-w-full min-w-0">
            <div className="relative size-9 rounded-full overflow-hidden border border-primary shrink-0 bg-card">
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
                  <ArchetypeSigil
                    archetypeId={hero.archetypeId}
                    compact
                    className="absolute inset-0"
                  />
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
          <h3 className="font-display text-2xl sm:text-4xl tracking-tight text-foreground line-clamp-2">
            {locationLabel}
          </h3>
        </div>
      </div>
    </div>
  )
}
