import { aliasLocationId } from "@/lib/game/location-id"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"

function resolveBoardId(raw: string | null | undefined): LocationId | undefined {
  if (!raw) return undefined
  return resolveLocationId(aliasLocationId(raw) ?? raw) ?? resolveLocationId(raw)
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** A new Harbor save is seeded on the docks before the hero's arrival port is written. */
function freshHarborStart(memory: Record<string, unknown> | null | undefined): boolean {
  if (!memory) return false
  if (memory.lastTurn) return false
  const tide = record(memory.tideglass)
  if (tide && Array.isArray(tide.moves) && tide.moves.length > 0) return false
  const world = record(memory.world)
  const clock = record(world?.clock)
  if (typeof clock?.turnCount === "number" && clock.turnCount > 0) return false
  return true
}

function sceneBoardId(
  memory: Record<string, unknown> | { scene?: { where?: string } } | null | undefined,
): LocationId | undefined {
  const scene = memory?.scene
  const where =
    scene && typeof scene === "object" && !Array.isArray(scene)
      ? (scene as { where?: unknown }).where
      : undefined
  return typeof where === "string" && where.length > 0 ? resolveBoardId(where) : undefined
}

function arrivalBoardId(
  memory: Record<string, unknown> | { scene?: { where?: string } } | null | undefined,
  playerLocation: string,
): LocationId | undefined {
  const fromScene = sceneBoardId(memory)
  if (fromScene && fromScene !== "loc_harbor_docks") return fromScene
  // The play board passes the hero's saved place. A bare world id with no scene
  // is not an arrival, even if the caller also passes a scene fallback id.
  if (fromScene !== "loc_harbor_docks") return undefined
  const fromPlayer = resolveBoardId(playerLocation)
  if (fromPlayer && fromPlayer !== "loc_harbor_docks") return fromPlayer
  return undefined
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
      if (resolved) {
        if (
          resolved === "loc_harbor_docks" &&
          freshHarborStart(memory as Record<string, unknown>)
        ) {
          const arrival = arrivalBoardId(memory, playerLocation)
          if (arrival) return arrival
        }
        return resolved
      }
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
