import type { CollisionGrid } from "@/lib/world2d/types"
import type { WorldSpawnPoint } from "@/lib/world2d/player/transitions"

export type TileSpawn = { tileX: number; tileY: number; id: string }

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function isWalkableSpawn(
  collision: CollisionGrid,
  tileX: number,
  tileY: number,
): boolean {
  return Boolean(collision.walkable[tileY]?.[tileX])
}

export function validSpawnPoints(
  spawns: WorldSpawnPoint[],
  collision: CollisionGrid,
): TileSpawn[] {
  return spawns.flatMap((spawn) => {
    if (spawn.tileX == null || spawn.tileY == null) return []
    if (!isWalkableSpawn(collision, spawn.tileX, spawn.tileY)) return []
    return [{ tileX: spawn.tileX, tileY: spawn.tileY, id: spawn.id }]
  })
}

/** Deterministic fallback: named key, then `default`, then the first walkable spawn. */
export function fallbackSpawn(
  spawns: WorldSpawnPoint[],
  collision: CollisionGrid,
  spawnKey = "default",
): TileSpawn | null {
  const valid = validSpawnPoints(spawns, collision)
  return valid.find((spawn) => spawn.id === spawnKey) ?? valid.find((spawn) => spawn.id === "default") ?? valid[0] ?? null
}

/**
 * Seeded random walkable spawn. Same seed + spawn list always returns the same tile.
 * Falls back to `fallbackSpawn` when the random pick is unusable.
 */
export function pickRandomValidSpawn(
  spawns: WorldSpawnPoint[],
  collision: CollisionGrid,
  seed: number,
  spawnKey?: string,
): TileSpawn | null {
  if (spawnKey) return fallbackSpawn(spawns, collision, spawnKey)
  const valid = validSpawnPoints(spawns, collision)
  if (valid.length === 0) return fallbackSpawn(spawns, collision)
  const index = Math.floor(mulberry32(seed)() * valid.length) % valid.length
  return valid[index] ?? fallbackSpawn(spawns, collision)
}
