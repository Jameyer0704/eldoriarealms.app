"use client"

import type { MilestoneStatus } from "@/lib/game/milestones"

export function MilestonesStrip({ milestones }: { milestones: MilestoneStatus[] }) {
  if (milestones.length === 0) return null

  return (
    <section className="min-w-0 max-w-full space-y-2 overflow-x-hidden" aria-label="Trophies">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Trophies</h3>
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">
        {milestones.map((row) => (
          <div
            key={row.id}
            className={`shrink-0 min-h-11 max-w-[10rem] rounded-md border px-3 py-2 ${row.unlocked ? "" : "opacity-60"}`}
            aria-label={row.unlocked ? `${row.title}, unlocked` : `${row.title}, locked`}
          >
            <p className="text-sm truncate">{row.title}</p>
            <p className="text-xs text-muted-foreground leading-snug">{row.detail}</p>
          </div>
        ))}
      </div>
    </section>
  )
}