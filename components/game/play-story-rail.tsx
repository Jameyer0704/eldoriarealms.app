"use client"

import type { Player } from "@/lib/types"
import type { HeroCardData } from "@/lib/game/hero-card"
import type { QuickGlanceQuest } from "@/lib/game/quick-glance"
import { HeroPortrait } from "@/components/game/hero-portrait"

export function PlayStoryRail({
  player,
  hero,
  quest,
}: {
  player: Player
  hero: HeroCardData
  quest: QuickGlanceQuest | null
}) {
  const role = [hero.race, hero.className].filter(Boolean).join(" · ")

  return (
    <aside
      className="hidden min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 md:flex"
      data-testid="play-story-rail"
      aria-label="Hero and current quest"
    >
      <div className="flex min-w-0 items-center gap-3">
        <HeroPortrait player={player} size={56} />
        <div className="min-w-0">
          <p className="font-display text-lg leading-tight break-words text-foreground">{hero.heroName}</p>
          <p className="text-sm text-muted-foreground break-words">
            {role || "Adventurer"} · Level {hero.level}
          </p>
          <p className="mt-1 text-sm tabular-nums text-foreground">
            {player.hit_points} / {player.max_hit_points} HP
          </p>
        </div>
      </div>
      <div className="min-w-0 rounded-lg border border-primary/25 bg-primary/5 px-3 py-3">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">Current quest</p>
        {quest ? (
          <>
            <p className="mt-1 font-display text-base leading-snug break-words text-foreground">{quest.title}</p>
            {quest.objective ? (
              <p className="mt-1 text-sm leading-snug break-words text-muted-foreground">{quest.objective}</p>
            ) : null}
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No active quest yet.</p>
        )}
      </div>
    </aside>
  )
}
