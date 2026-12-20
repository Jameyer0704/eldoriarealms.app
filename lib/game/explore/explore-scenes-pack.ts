import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { LOCATIONS } from "@/lib/game/locations"

/** Serializable explore scenes for the client play board (server-only call). */
export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  const out: Record<string, ExploreScene> = {}
  // The board uses runtime ids. Keep authored ids inside each scene so
  // actions resolve against the same embedded content on the server.
  for (const { id } of LOCATIONS) {
    const scene = getExploreSceneByLocationId(id.replaceAll("_", "-"))
    if (scene) out[id] = sceneForRenderer(scene)
  }
  return out
}
