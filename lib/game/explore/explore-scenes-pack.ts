import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { LOCATIONS } from "@/lib/game/locations"
import { logger } from "@/lib/logger"

/** Send only playable rooms, keyed by the same IDs the board resolves on travel. */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const out: Record<string, ExploreScene> = {}
  const failures: Record<string, string> = {}
  for (const { id } of LOCATIONS) {
    try {
      // Share the action loader's authored locations, sidecar precedence and cache.
      const scene = getExploreSceneByLocationId(id)
      if (scene) out[id] = sceneForRenderer(scene)
    } catch (error) {
      // Only this room falls back to the story and map. Keep rendering later rooms.
      failures[id] = String(error)
    }
  }
  if (Object.keys(failures).length) logger.error("explore_scene_pack_failed", { failures })
  return out
}
