import { loadAuthoredLocations } from "@/lib/content/authored"
import { aliasLocationId } from "@/lib/game/location-id"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { loadAllExploreScenes } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { logger } from "@/lib/logger"

function packKeyForScene(scene: ExploreScene): string {
  return aliasLocationId(scene.locationId) ?? scene.locationId.replaceAll("-", "_")
}

/** Send playable rooms from the full authored catalog, keyed like travel-graph location ids. */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const out: Record<string, ExploreScene> = {}
  const failures: Record<string, string> = {}

  const reportInvalid = (source: string, error: unknown) => {
    if (error instanceof SyntaxError) {
      logger.error("explore_scene_batch_invalid_json", { source })
      return
    }
    logger.error("explore_scene_skipped", {
      source,
      reason: String(error).split("\n", 1)[0],
    })
  }

  const locations = loadAuthoredLocations({ onInvalidLocation: reportInvalid })
  let byLocationId: Map<string, ExploreScene>
  try {
    byLocationId = loadAllExploreScenes({
      locations,
      onInvalidScene: reportInvalid,
    }).byLocationId
  } catch (error) {
    logger.error("explore_scene_pack_failed", { error: String(error) })
    return {}
  }

  for (const scene of byLocationId.values()) {
    const packKey = packKeyForScene(scene)
    try {
      out[packKey] = sceneForRenderer(scene)
    } catch (error) {
      // Only this room falls back to the story and map. Keep rendering later rooms.
      failures[packKey] = String(error)
    }
  }

  if (Object.keys(failures).length) logger.error("explore_scene_pack_failed", { failures })
  return out
}