"use client"

import { useRouter } from "next/navigation"
import { ExploreStage } from "@/components/explore/explore-stage"
import type { ExploreScene } from "@/lib/game/explore/schema"

export function ExplorePreview({ scene, from }: { scene: ExploreScene; from?: string }) {
  const router = useRouter()
  return (
    <main className="mx-auto h-dvh max-w-[480px] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <ExploreStage
        key={scene.locationId}
        scene={scene}
        timeOfDay="dusk"
        conditionContext={{ time: "dusk" }}
        initialPosition={from ? scene.spawns[`from:${from}`] : undefined}
        onTravel={(exit) => {
          const query = new URLSearchParams({ from: scene.locationId, via: exit.hotspotId })
          router.push(`/dev/explore?${query}`)
        }}
      />
    </main>
  )
}