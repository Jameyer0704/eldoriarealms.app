import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { lookupByLocationId } from "@/lib/game/location-id"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { LocationId } from "@/lib/game/locations"

function exploreRecord(storyMemory: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  const raw = storyMemory?.explore
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
}

export function pendingTravelDestinationId(
  storyMemory: Record<string, unknown> | null | undefined,
): LocationId | undefined {
  const explore = exploreRecord(storyMemory)
  const pending = explore?.pendingTravel
  if (!pending || typeof pending !== "object" || Array.isArray(pending)) return undefined
  const to = (pending as { to?: unknown }).to
  return typeof to === "string" ? (to as LocationId) : undefined
}

export function storyMemoryBoardLocationId(
  storyMemory: Record<string, unknown> | null | undefined,
  fallbackLocationId: string,
): LocationId | undefined {
  return (
    resolveExploreBoardLocationId(storyMemory, fallbackLocationId) ??
    (fallbackLocationId as LocationId)
  )
}

export function resolveActiveExploreScene(
  scene: ExploreScene,
  storyMemory: Record<string, unknown> | null | undefined,
  scenesByLocationId: Record<string, ExploreScene> | undefined,
  optimisticLocationId: LocationId | null,
): ExploreScene {
  const memoryId = storyMemoryBoardLocationId(storyMemory, scene.locationId)
  const pending = pendingTravelDestinationId(storyMemory)
  const targetId = optimisticLocationId ?? pending ?? memoryId ?? scene.locationId
  if (targetId === scene.locationId) return scene
  return lookupByLocationId(scenesByLocationId, targetId) ?? scene
}
