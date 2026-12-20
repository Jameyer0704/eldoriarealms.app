import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { loadAllExploreScenes } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"

/** Serializable explore scenes for the client play board (server-only call). */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const { byLocationId } = loadAllExploreScenes()
  const out: Record<string, ExploreScene> = {}
  for (const [id, scene] of byLocationId) {
    out[id] = sceneForRenderer(scene)
  }
  return out
}