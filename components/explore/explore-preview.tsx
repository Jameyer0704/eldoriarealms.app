"use client"

import { useRouter } from "next/navigation"
import { ExploreStage } from "@/components/explore/explore-stage"
import type { ExploreScene } from "@/lib/game/explore/schema"

export function ExplorePreview({ scene, from }: { scene: ExploreScene; from?: string }) {
  const router = useRouter()
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", minHeight: "100dvh" }}>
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
