"use client"

import { useState, useEffect } from "react"
import type { Player, CharacterBackground, CharacterAlignment } from "@/lib/types"
import { createCharacter } from "@/app/actions/character-actions"
import type { CharacterMeta } from "@/lib/game/character-meta"
import { getStoryBackground, getStoryHeart } from "@/lib/game/story-picks"
import { CreatorFlow } from "@/components/character-creator/creator-flow"
import { AdvancedCharacterFlow } from "@/components/character-creator/advanced-flow"
import {
  STORY_ARCHETYPES,
  type StoryArchetype,
} from "@/components/character-creator/story-archetypes"
import { metaFromArchetypePreset } from "@/lib/character-creator/meta-from-archetype"
import { characterRaceForCreateCharacter } from "@/lib/character-creator/character-race-for-save"

interface CharacterCreatorProps {
  sessionId: string
  tideglassOpening?: boolean
  recommendedId?: string
  onComplete: (player: Player) => void
}

type CreatorMode = "guided" | "manual"

export function CharacterCreator({ sessionId, recommendedId, tideglassOpening, onComplete }: CharacterCreatorProps) {
  const [mode, setMode] = useState<CreatorMode>("guided")
  const [hintId, setHintId] = useState<string | undefined>(recommendedId)
  const [isCreating, setIsCreating] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const hint = sessionStorage.getItem("eldoria-archetype-hint")
    if (hint) {
      setHintId(hint)
      sessionStorage.removeItem("eldoria-archetype-hint")
    }
  }, [])

  const submitArchetype = async (archetype: StoryArchetype, name: string, meta: CharacterMeta) => {
    const preset = archetype.preset
    setSaveFailed(false)
    setIsCreating(true)
    try {
      const savedPlayer = await createCharacter({
        session_id: sessionId,
        character_name: name.trim() || preset.label,
        character_class: preset.character_class,
        character_race: characterRaceForCreateCharacter(meta, preset.character_race),
        background: getStoryBackground(meta.storyBackground ?? "everyfolk").dbBackground as CharacterBackground,
        alignment: getStoryHeart(meta.storyHeart ?? "balanced").label as CharacterAlignment,
        spells: [...preset.spells],
        strength: preset.strength,
        dexterity: preset.dexterity,
        constitution: preset.constitution,
        intelligence: preset.intelligence,
        wisdom: preset.wisdom,
        charisma: preset.charisma,
        character_meta: meta,
      })
      onComplete(savedPlayer)
    } catch {
      setSaveFailed(true)
      setIsCreating(false)
    }
  }

  if (mode === "guided") {
    return (
      <CreatorFlow
        archetypes={STORY_ARCHETYPES}
        tideglassOpening={tideglassOpening}
        recommendedId={hintId}
        submitting={isCreating}
        saveFailed={saveFailed}
        onAdvanced={() => setMode("manual")}
        onBegin={(archetype, heroName, meta) => {
          void submitArchetype(archetype as StoryArchetype, heroName, meta)
        }}
      />
    )
  }

  return (
    <AdvancedCharacterFlow
      sessionId={sessionId}
      onBackToGuided={() => setMode("guided")}
      onComplete={onComplete}
    />
  )
}

export { STORY_ARCHETYPES, metaFromArchetypePreset }