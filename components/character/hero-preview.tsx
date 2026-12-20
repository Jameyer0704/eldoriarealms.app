"use client"

import { useState } from "react"
import { HeroSteps } from "@/components/character/hero-steps"
import { AdvancedCharacterFlow } from "@/components/character-creator/advanced-flow"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"

/** Local preview of the six hero steps. The route 404s in production. */
export function HeroPreview({
  initialStep = 1,
  initialName = "",
  startRandomized = false,
  initialMode = "guided",
}: {
  initialStep?: number
  initialName?: string
  startRandomized?: boolean
  initialMode?: "guided" | "advanced"
}) {
  const [mode, setMode] = useState<"guided" | "advanced">(initialMode)

  if (mode === "advanced") {
    return (
      <AdvancedCharacterFlow
        sessionId="preview"
        onBackToGuided={() => setMode("guided")}
        onComplete={() => {}}
      />
    )
  }

  return (
    <HeroSteps
      archetypes={STORY_ARCHETYPES}
      submitting={false}
      onAdvanced={() => setMode("advanced")}
      onBegin={() => {}}
      initialStep={initialStep}
      initialName={initialName}
      startRandomized={startRandomized}
    />
  )
}
