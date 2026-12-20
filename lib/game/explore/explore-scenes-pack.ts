import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { LOCATIONS } from "@/lib/game/locations"
import { logger } from "@/lib/logger"

/** Send only playable rooms, keyed by the same IDs the board resolves on travel. */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const out: Record<string, ExploreScene> = {}
  try {
    for (const { id } of LOCATIONS) {
      // Share the action loader's authored locations, sidecar precedence and cache.
      const scene = getExploreSceneByLocationId(id)
      if (scene) out[id] = sceneForRenderer(scene)
    }
  } catch (error) {
    // A bad content release must not lock players out of the creator or their saves.
    // GameBoard already renders the story and map when a scene is unavailable.
    logger.error("explore_scene_pack_failed", { reason: String(error) })
  }
  return out
}
