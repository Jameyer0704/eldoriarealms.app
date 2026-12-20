import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { harborStarterLocationIds } from "@/lib/world/regions/location-bridge"

/** Serializable explore scenes for the client play board (server-only call). */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const out: Record<string, ExploreScene> = {}
  // Use the action resolver's authored scenes, sending only the playable Harbor locations.
  for (const id of harborStarterLocationIds()) {
    const scene = getExploreSceneByLocationId(id)
    if (scene) out[id] = sceneForRenderer(scene)
  }
  return out
}
