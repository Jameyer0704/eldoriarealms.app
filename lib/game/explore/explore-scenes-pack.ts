import { loadAuthoredLocations } from "@/lib/content/authored"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { loadAllExploreScenes } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"

/** Serializable explore scenes for the client play board (server-only call). */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  try {
    const { byLocationId } = loadAllExploreScenes({ locations: loadAuthoredLocations() })
    const out: Record<string, ExploreScene> = {}
    for (const [id, scene] of byLocationId) {
      out[id] = sceneForRenderer(scene)
    }
    return out
  } catch (error) {
    console.error("serializeExploreScenesPack failed:", error)
    return {}
  }
}