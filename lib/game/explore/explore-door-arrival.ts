import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"

/** Confirmed destination when the player travels through an explore door hotspot. */
export function exploreDoorTravelDestination(
  exploreTurn: ExploreActionRequest | undefined,
): LocationId | undefined {
  if (!exploreTurn?.action?.target) return undefined
  const { verb, target, source } = exploreTurn.action
  if (verb !== "travel" || target.kind !== "door") return undefined
  if (source !== "radial" && source !== "tap" && source !== "map") return undefined
  const raw = getExploreSceneByLocationId(exploreTurn.locationId)
  if (!raw) return undefined
  const scene = sceneForRenderer(raw)
  const exit = scene.exits.find((row) => row.hotspotId === target.id)
  if (!exit) return undefined
  return resolveLocationId(String(exit.to)) ?? (exit.to as LocationId)
}

export function exploreDoorTravelDestinationForScene(
  exploreTurn: ExploreActionRequest | undefined,
  scene: ExploreScene | undefined,
): LocationId | undefined {
  if (!exploreTurn?.action?.target || !scene) return undefined
  const { verb, target } = exploreTurn.action
  if (verb !== "travel" || target.kind !== "door") return undefined
  const exit = scene.exits.find((row) => row.hotspotId === target.id)
  if (!exit) return undefined
  return resolveLocationId(String(exit.to)) ?? (exit.to as LocationId)
}