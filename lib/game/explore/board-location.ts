import { aliasLocationId } from "@/lib/game/location-id"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"

function resolveBoardId(raw: string | null | undefined): LocationId | undefined {
  if (!raw) return undefined
  return resolveLocationId(aliasLocationId(raw) ?? raw) ?? resolveLocationId(raw)
}

/** Location id for the explore canvas — prefer confirmed world id, then narrative scene. */
export function resolveExploreBoardLocationId(
  memory: Record<string, unknown> | { world?: { currentLocationId?: string }; scene?: { where?: string } } | null | undefined,
  playerLocation: string,
): LocationId | undefined {
  const world = memory?.world
  if (world && typeof world === "object" && !Array.isArray(world)) {
    const current = (world as { currentLocationId?: unknown }).currentLocationId
    if (typeof current === "string" && current.length > 0) {
      const resolved = resolveBoardId(current)
      if (resolved) return resolved
    }
  }
  const scene = memory?.scene
  const where =
    scene && typeof scene === "object" && !Array.isArray(scene)
      ? (scene as { where?: unknown }).where
      : undefined
  if (typeof where === "string" && where.length > 0) {
    const resolved = resolveBoardId(where)
    if (resolved) return resolved
  }
  return resolveBoardId(playerLocation)
}
