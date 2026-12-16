"use client"

import { useEffect, useState } from "react"
import { PaintedArchetype } from "./painted-archetype"
import {
  HERO_ARCHETYPES,
  pickRandomArchetype,
  type HeroArchetype,
} from "@/lib/game/hero-archetypes"

export function QuickArchetypePicker({
  archetypes = HERO_ARCHETYPES,
  selectedId,
  disabled,
  onSelect,
}: {
  archetypes?: readonly HeroArchetype[]
  selectedId: string | null
  disabled?: boolean
  onSelect: (hero: HeroArchetype) => void
}) {
  const [lastId, setLastId] = useState<string | undefined>(selectedId ?? undefined)

  useEffect(() => {
    if (selectedId) setLastId(selectedId)
  }, [selectedId])

  const surprise = () => {
    const hero = pickRandomArchetype(lastId)
    setLastId(hero.id)
    onSelect(hero)
  }

  return (
    <section className="min-w-0 max-w-full overflow-x-hidden space-y-3">
      <div>
        <h2 className="text-base font-display font-semibold text-primary">Quick-Build Hero</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Fills every field. Nothing is saved until you finish the builder.
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto min-w-0 max-w-full pb-1 sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible">
        {archetypes.map((hero) => (
          <button
            key={hero.id}
            type="button"
            disabled={disabled}
            aria-pressed={selectedId === hero.id}
            className="shrink-0 w-[9.5rem] sm:w-auto min-h-[44px] min-w-0 whitespace-normal break-words text-left rounded-xl border border-primary/25 bg-card/50 p-3 transition-colors hover:border-primary/40 disabled:opacity-50"
            onClick={() => onSelect(hero)}
          >
            <PaintedArchetype id={hero.id} size={40} />
            <span className="font-display text-sm text-primary block">{hero.title}</span>
            <span className="text-xs text-muted-foreground block mt-0.5">{hero.tagline}</span>
            <span className="text-xs text-muted-foreground/80 block mt-1">{hero.characterClass}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={disabled}
        className="min-h-[44px] w-full whitespace-normal rounded-xl border border-dashed border-primary/30 px-4 py-2 text-base text-primary hover:bg-primary/5 disabled:opacity-50"
        onClick={surprise}
      >
        Surprise Me
      </button>
    </section>
  )
}