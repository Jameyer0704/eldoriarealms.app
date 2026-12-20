import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { LocationId } from "@/lib/game/locations"

// The board can enter the docks without a page navigation. Keep its rollout
// explicit so adding a location to the authored catalogue never ships its
// data (including unfinished scenes) to every game session.
const boardLocations = ["loc_harbor_docks"] as const satisfies readonly LocationId[]

export function serializeExploreScenesPack(): Record<string, ExploreScene> {
  return Object.fromEntries(boardLocations.map((id) => [id, sceneForRenderer(requireExploreSceneByLocationId(id))]))
}
