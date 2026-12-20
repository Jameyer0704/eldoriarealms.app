import { loadAuthoredLocations } from "@/lib/content/authored"
import { ENCOUNTER_REWARDS } from "@/lib/game/explore/combat-rewards"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { loadAllExploreScenes } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"

/** Give combat the same embedded arenas as the server, including the newer docks map. */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const locations = loadAuthoredLocations().filter((location) =>
    Object.hasOwn(ENCOUNTER_REWARDS, location.id),
  )
  const { byLocationId } = loadAllExploreScenes({ locations })
  const out: Record<string, ExploreScene> = {}
  for (const [id, scene] of byLocationId) {
    out[id] = sceneForRenderer(scene)
  }
  return out
}
