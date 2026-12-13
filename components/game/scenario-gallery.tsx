"use client"

import { useMemo, useState } from "react"
import {
  STARTER_SCENARIOS,
  type ScenarioGenre,
  type ScenarioTone,
  type StarterScenario,
} from "@/lib/game/starter-scenarios"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { cn } from "@/lib/utils"

const GENRE_PILLS: { id: "all" | ScenarioGenre; label: string }[] = [
  { id: "all", label: "All" },
  { id: "intrigue", label: "Intrigue" },
  { id: "heist", label: "Heist" },
  { id: "romance", label: "Romance" },
  { id: "academy", label: "Academy" },
  { id: "mystery", label: "Mystery" },
  { id: "survival", label: "Survival" },
]

const TONE_LABELS: Record<ScenarioTone, string> = {
  "court-intrigue": "court intrigue",
  caper: "caper",
  "slow-burn": "slow burn",
  campus: "campus",
  cozy: "cozy",
  frontier: "frontier",
}

const ARCHETYPE_LABELS: Record<StarterScenario["archetypeId"], string> = {
  enchantress: "The Enchantress",
  scholar: "The Scholar",
  shadow: "The Shadow",
  knight: "The Knight",
  wanderer: "The Wanderer",
  devoted: "The Devoted",
}

export function ScenarioGallery({
  selectedId,
  onSelect,
  onPlay,
  disabled,
  onClearSelection,
}: {
  selectedId: string | null
  onSelect: (id: string) => void
  onPlay: (id: string) => void
  disabled: boolean
  onClearSelection?: () => void
}) {
  const [genre, setGenre] = useState<"all" | ScenarioGenre>("all")

  const visible = useMemo(() => {
    if (genre === "all") return STARTER_SCENARIOS
    return STARTER_SCENARIOS.filter((s) => s.genres.includes(genre))
  }, [genre])

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      <div>
        <p className="eyebrow mb-2">Starter scenarios</p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Pick a one-chapter hook, then shape your hero. Each path is PG-13 and plays in your browser.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto min-w-0 pb-1">
        {GENRE_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            aria-pressed={genre === pill.id}
            className={cn(
              "min-h-11 shrink-0 rounded-full px-4 text-sm border transition-colors",
              genre === pill.id
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border/60 bg-muted/30 text-muted-foreground",
            )}
            onClick={() => setGenre(pill.id)}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((scenario) => {
          const companion = npcDefinitionById(scenario.companionId)?.name ?? "a companion"
          const selected = selectedId === scenario.id
          return (
            <article
              key={scenario.id}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "min-w-0 overflow-hidden rounded-xl border p-4 space-y-2 cursor-pointer transition-colors",
                selected ? "border-primary bg-primary/5" : "border-border/60 bg-muted/20",
              )}
              onClick={() => onSelect(scenario.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onSelect(scenario.id)
                }
              }}
              role="button"
              tabIndex={0}
            >
              <h3 className="font-display text-base text-gilt">{scenario.title}</h3>
              <p className="text-sm text-muted-foreground">{scenario.tagline}</p>
              <p className="text-xs text-muted-foreground">
                {scenario.genres.join(" · ")} · {TONE_LABELS[scenario.tone]}
              </p>
              <p className="text-xs truncate">{scenario.location}</p>
              <p className="text-xs">With {companion}</p>
              <p className="text-xs text-primary/90">
                Suggested hero: {ARCHETYPE_LABELS[scenario.archetypeId]}
              </p>
              <button
                type="button"
                className="min-h-11 w-full rounded-md border border-primary/40 bg-primary/10 text-sm font-medium hover:bg-primary/15"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation()
                  onPlay(scenario.id)
                }}
              >
                Play this scenario
              </button>
            </article>
          )
        })}
      </div>

      {selectedId && onClearSelection ? (
        <button
          type="button"
          className="min-h-11 w-full text-sm text-muted-foreground underline-offset-2 hover:underline"
          onClick={onClearSelection}
          disabled={disabled}
        >
          Start without a scenario
        </button>
      ) : null}
    </div>
  )
}