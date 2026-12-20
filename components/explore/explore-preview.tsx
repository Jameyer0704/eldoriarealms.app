import { ExploreStage } from "@/components/explore/explore-stage"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

export function ExplorePreview() {
  const scene = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
  return (
    <main className="mx-auto h-dvh max-w-[480px] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <ExploreStage scene={scene} timeOfDay="dusk" />
    </main>
  )
}
