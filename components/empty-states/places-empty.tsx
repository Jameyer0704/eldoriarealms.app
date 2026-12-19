"use client"

import { EmptyStateFrame } from "./empty-state-frame"

const PLACES_VIGNETTE = "/images/eldoria/cartoon/ui/empty-places.webp"

export function PlacesEmpty({ onOpenMap }: { onOpenMap?: () => void }) {
  return (
    <EmptyStateFrame
      heading="No places remembered yet"
      body="The places you walk will gather here, each with its own light and its secrets."
      glyph="🗺️"
      imageSrc={PLACES_VIGNETTE}
      ctaLabel={onOpenMap ? "Open the map" : undefined}
      onCta={onOpenMap}
    />
  )
}