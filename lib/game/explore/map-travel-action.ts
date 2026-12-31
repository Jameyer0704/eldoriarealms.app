import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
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
  position?: { x: number; y: number }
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
  const locationId = input.fromScene?.locationId ?? input.fromLocationId.replaceAll("_", "-")
  const request: ExploreActionRequest = {
    action,
    locationId,
    ...(input.position ? { exploreState: { pos: { [locationId]: input.position } } } : {}),
  }
  const standAt = input.fromScene?.spawns.default ?? { x: 0.5, y: 0.7 }
  const hotspot = travelMapHotspot(input.toLocationId, standAt)
  const hint = input.fromScene
    ? buildExploreCanonicalSentence(input.fromScene, action, hotspot)
    : `I set out for ${locationById(input.toLocationId).name}.`
  return { request, hint }
}

/** The sentence the travel map writes into the composer. */
export function typedMapTravelDestination(action: string): string | undefined {
  const match = action.trim().match(/^(?:I|we) set out for (.+?)[.!?]*$/i)
  const name = match?.[1]?.trim()
  return name || undefined
}
