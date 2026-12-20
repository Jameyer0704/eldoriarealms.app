import { ExploreStage } from "@/components/explore/explore-stage"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

export function ExplorePreview() {
  const scene = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", minHeight: "100dvh" }}>
      <ExploreStage scene={scene} timeOfDay="dusk" />
    </main>
  )
}