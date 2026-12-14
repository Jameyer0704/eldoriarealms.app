"use client"

import { HeroSteps } from "@/components/character/hero-steps"

const PREVIEW_ARCHETYPES = [
  { id: "enchantress", title: "The Enchantress", tagline: "Magic and charm" },
  { id: "scholar", title: "The Scholar", tagline: "Secrets and starlight" },
  { id: "shadow", title: "The Shadow", tagline: "Wit and nerve" },
  { id: "knight", title: "The Knight", tagline: "Honor and devotion" },
  { id: "wanderer", title: "The Wanderer", tagline: "Wild hearts, open roads" },
  { id: "devoted", title: "The Devoted", tagline: "Faith and healing" },
] as const

/** Local preview of the six hero steps. The route 404s in production. */
export function HeroPreview({
  initialStep = 1,
  initialName = "",
  startRandomized = false,
}: {
  initialStep?: number
  initialName?: string
  startRandomized?: boolean
}) {
  return (
    <HeroSteps
      archetypes={PREVIEW_ARCHETYPES}
      submitting={false}
      onAdvanced={() => {}}
      onBegin={() => {}}
      initialStep={initialStep}
      initialName={initialName}
      startRandomized={startRandomized}
    />
  )
}
