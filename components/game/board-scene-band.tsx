"use client"

import { ScenePortrait, SceneStage } from "@/components/scene"
import { cartoonPlateVariantForLocation } from "@/components/scene/scene-plates"
import { locationSlugForId } from "@/lib/art/eldoria-plates"
import { resolveLocationId } from "@/lib/game/locations"
import { npcDefinitionByName } from "@/lib/world/npc-cast"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import type { PortraitMood } from "@/lib/art/eldoria-plates"
import { useSceneMobile } from "@/components/scene/use-scene-mobile"
import { boardPortraitSrc } from "./board-cartoon-portraits"
import styles from "./board-scene-band.module.css"
import { cn } from "@/lib/utils"

export interface BoardSceneBandProps {
  locationLabel: string
  timeOfDay?: string
  companionName?: string
  companionMood?: PortraitMood
  className?: string
  loading?: boolean
}

export function BoardSceneBand({
  locationLabel,
  timeOfDay = "afternoon",
  companionName,
  companionMood = "neutral",
  className,
  loading = false,
}: BoardSceneBandProps) {
  const mobile = useSceneMobile(false)
  const locationId = resolveLocationId(locationLabel)
  const locationSlug = locationId
    ? locationSlugForId(locationId)
    : locationSlugForId(locationLabel.replace(/\s+/g, "_").toLowerCase())
  const plateVariant = cartoonPlateVariantForLocation(locationSlug, timeOfDay)

  const companionDef = companionName && !isBlockedSpeakerName(companionName) ? npcDefinitionByName(companionName) : null
  const companionId = companionDef?.id ?? null

  return (
    <section
      className={cn(styles.band, mobile && styles.mobileCover, className)}
      aria-label={`Scene at ${locationLabel}`}
      data-testid="board-scene-band"
    >
      <SceneStage
        locationSlug={locationSlug}
        plateVariant={plateVariant}
        preferMobilePlate={false}
        loading={loading}
        className="w-full"
      >
        {companionId ? (
          <div className={styles.portraitRow}>
            <ScenePortrait
              src={boardPortraitSrc(companionId, companionMood)}
              mood={companionMood}
              alt={companionName ?? ""}
              speaking
            />
          </div>
        ) : null}
      </SceneStage>
    </section>
  )
}