"use client"

import { useMemo, useState } from "react"
import { STARTER_SCENARIOS, type ScenarioGenre } from "@/lib/game/starter-scenarios"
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

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((scenario) => {
          const selected = selectedId === scenario.id
          const genreLabel =
            GENRE_PILLS.find((pill) => pill.id === scenario.genres[0])?.label ?? scenario.genres[0]
          return (
            <article
              key={scenario.id}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "flex min-w-0 relative flex-col gap-2 overflow-hidden rounded-xl border p-3 transition-[border-color,box-shadow,background-color]",
                selected
                  ? "border-primary bg-primary/10 shadow-[inset_0_0_0_1px_oklch(0.78_0.13_80/0.35)]"
                  : "border-primary/25 bg-[oklch(0.14_0.014_55/0.65)] hover:border-primary/45 hover:shadow-[0_8px_24px_-16px_oklch(0.78_0.13_80/0.35)]",
              )}

            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base leading-tight text-gilt"><button
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  className="min-h-11 text-left after:absolute after:inset-0"
                  onClick={() => onSelect(scenario.id)}
                >{scenario.title}</button></h3>
                <span className="shrink-0 rounded-full border border-primary/35 px-2 py-0.5 text-[11px] uppercase tracking-wide text-primary">
                  {genreLabel}
                </span>
              </div>
              <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                {scenario.tagline}
              </p>
              <p className="truncate text-xs text-muted-foreground">{scenario.location}</p>
              <button
                type="button"
                className="relative mt-auto min-h-11 w-full rounded-md border border-primary/40 bg-primary/10 text-sm font-medium transition-colors hover:bg-primary/15"
                disabled={disabled}
                onClick={() => onPlay(scenario.id)}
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
          Clear selected scenario
        </button>
      ) : null}
    </div>
  )
}