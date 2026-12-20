import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import type { ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import type { LocationId } from "@/lib/game/locations"
import { locationById } from "@/lib/game/locations"

export function travelMapHotspot(
  toLocationId: LocationId,
  standAt: { x: number; y: number },
): ExploreHotspot {
  const label = locationById(toLocationId).name
  return {
    id: `map-travel-${toLocationId}`,
    label,
    type: "door",
    standAt,
    shape: { kind: "circle", x: standAt.x, y: standAt.y, r: 0.02 },
    actions: ["go_through"],
    defaultAction: "go_through",
  }
}

export function buildMapTravelExploreRequest(input: {
  sessionId: string
  fromLocationId: LocationId
  toLocationId: LocationId
  mode: "walk" | "fast"
  source?: "map" | "typed"
  clientTurn: number
  exploreState: Pick<ExplorePersistedState, "pos" | "takenLoot" | "shops">
  conditionContext?: ExploreActionRequest["conditionContext"]
  fromScene?: ExploreScene
}): { request: ExploreActionRequest; hint: string } {
  const action: ExploreActionRequest["action"] = {
    id: crypto.randomUUID(),
    sessionId: input.sessionId,
    source: input.source ?? "map",
    verb: "travel",
    target: { kind: "location", id: input.toLocationId },
    clientTurn: input.clientTurn,
    ...(input.mode === "fast" ? { choiceId: "fast" } : {}),
  }
  const request: ExploreActionRequest = {
    action,
    locationId: input.fromScene?.locationId ?? input.fromLocationId.replaceAll("_", "-"),
    exploreState: {
      takenLoot: input.exploreState.takenLoot,
      pos: input.exploreState.pos,
      shops: input.exploreState.shops,
    },
    conditionContext: input.conditionContext,
  }
  const standAt = input.fromScene?.spawns.default ?? { x: 0.5, y: 0.7 }
  const hotspot = travelMapHotspot(input.toLocationId, standAt)
  const hint = input.fromScene
    ? buildExploreCanonicalSentence(input.fromScene, action, hotspot)
    : `I set out for ${locationById(input.toLocationId).name}.`
  return { request, hint }
}
