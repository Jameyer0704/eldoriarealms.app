"use client"

import { HarborSprite } from "@/components/character/harbor-sprite"
import { placeLabel } from "@/lib/game/place-label"
import { tideStart, tideView } from "@/lib/game/tideglass"
import type { LineageId } from "@/lib/game/appearance"

export function TideglassOpeningBlock({
  location,
  companion,
  scene,
  dialogue,
  heroName,
  harborLook,
  lineage,
}: {
  location: string
  companion: string
  scene: string
  dialogue: string
  heroName: string
  harborLook: string
  lineage: LineageId
}) {
  return (
    <section
      aria-label="First scene"
      className="rounded-2xl border border-amber-200/35 bg-gradient-to-br from-slate-950 to-teal-950 p-4 text-stone-100"
    >
      <div className="flex items-center gap-3 text-sm text-teal-100">
        <span>
          {placeLabel(location)} · Dusk
        </span>
        <span aria-hidden className="h-px flex-1 bg-teal-100/30" />
        <span>{companion}</span>
      </div>
      <div className="my-2 flex items-center gap-3">
        <HarborSprite actor="hero" look={harborLook} ancestry={lineage} size={64} />
        <p className="break-words font-display text-2xl text-amber-200">{heroName}</p>
      </div>
      <p>{scene}</p>
      <p className="mt-2 italic">{dialogue}</p>
      <details className="mt-3 text-sm">
        <summary className="min-h-11 cursor-pointer text-amber-200">Preview your first choice</summary>
        <dl className="mt-2 space-y-2">
          {tideView(tideStart()).choices.map((choice) => (
            <div key={choice.id}>
              <dt className="font-medium text-teal-100">{choice.label}</dt>
              <dd className="text-stone-300">{choice.stake}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}