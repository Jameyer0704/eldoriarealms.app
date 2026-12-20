import { resolveLocationId, type LocationId } from "@/lib/game/locations"

/** Location id for the explore canvas — prefer confirmed world id, then narrative scene. */
export function resolveExploreBoardLocationId(
  memory: Record<string, unknown> | { world?: { currentLocationId?: string }; scene?: { where?: string } } | null | undefined,
  playerLocation: string,
): LocationId | undefined {
  const world = memory?.world
  if (world && typeof world === "object" && !Array.isArray(world)) {
    const current = (world as { currentLocationId?: unknown }).currentLocationId
    if (typeof current === "string" && current.length > 0) {
      return resolveLocationId(current)
    }
  }
  const scene = memory?.scene
  const where =
    scene && typeof scene === "object" && !Array.isArray(scene)
      ? (scene as { where?: unknown }).where
      : undefined
  if (typeof where === "string" && where.length > 0) {
    return resolveLocationId(where)
  }
  return resolveLocationId(playerLocation)
}