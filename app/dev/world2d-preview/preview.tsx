"use client"

import { WorldView2D } from "@/components/world2d/world-view-2d"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

export function World2dPreview({
  regionId,
  scene,
  scenes,
  time,
}: {
  regionId: World2dSliceRegionId
  scene: ExploreScene
  scenes: Record<string, ExploreScene>
  time: string
}) {
  return (
    <main className="h-dvh w-full bg-[#1a1f28]">
      <WorldView2D
        sessionId="world2d-dev-preview"
        regionId={regionId}
        scene={scene}
        exploreScenesByLocationId={scenes}
        storyMemory={{ clock: { day: 1, time } }}
        allowMature={false}
        persistProgress={false}
        className="h-full"
        onSubmitExploreTurn={async () => undefined}
        fallback={<p className="p-4 text-sm text-amber-100">World renderer failed to boot.</p>}
      />
    </main>
  )
}
