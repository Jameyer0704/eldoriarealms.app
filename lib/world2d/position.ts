import type { World2dPersistedPosition, World2dSliceRegionId } from "@/lib/world2d/types"
import type { ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { LoadedWorldRegion } from "@/lib/world2d/types"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import { REGION_COLS, REGION_ROWS } from "@/lib/world2d/constants"

export function parseWorld2dPosition(
  explore: ExplorePersistedState,
): World2dPersistedPosition | null {
  const raw = explore.world2d
  if (!raw) return null
  if (raw.regionId !== "harbor_estuary" && raw.regionId !== "rivervale") return null
  if (typeof raw.tileX !== "number" || typeof raw.tileY !== "number") return null
  return {
    regionId: raw.regionId,
    tileX: raw.tileX,
    tileY: raw.tileY,
    ...(raw.facing === "down" ||
    raw.facing === "left" ||
    raw.facing === "right" ||
    raw.facing === "up"
      ? { facing: raw.facing }
      : {}),
  }
}

export function resolveSpawnPosition(
  region: LoadedWorldRegion,
  world2d: World2dPersistedPosition | null,
  spawnKey = "default",
): World2dPersistedPosition {
  const regionId = region.regionId
  if (
    world2d &&
    world2d.regionId === regionId &&
    isWalkableTile(region.collision, world2d.tileX, world2d.tileY)
  ) {
    return world2d
  }
  const spawn = region.spawns[spawnKey] ?? region.spawns.default
  if (spawn && isWalkableTile(region.collision, spawn.tileX, spawn.tileY)) {
    return { regionId, tileX: spawn.tileX, tileY: spawn.tileY, facing: "down" }
  }
  const fallback = region.spawns.default!
  return { regionId, tileX: fallback.tileX, tileY: fallback.tileY, facing: "down" }
}

export function isWorld2dSaveTileInBounds(tileX: number, tileY: number): boolean {
  return (
    Number.isInteger(tileX) &&
    Number.isInteger(tileY) &&
    tileX >= 0 &&
    tileY >= 0 &&
    tileX < REGION_COLS &&
    tileY < REGION_ROWS
  )
}

export function normalizeWorld2dSavePosition(
  pos: World2dPersistedPosition,
): World2dPersistedPosition {
  if (pos.regionId !== "harbor_estuary" && pos.regionId !== "rivervale") {
    throw new Error("WORLD2D_REGION_INVALID")
  }
  if (!isWorld2dSaveTileInBounds(pos.tileX, pos.tileY)) {
    throw new Error("WORLD2D_POSITION_INVALID")
  }
  return {
    regionId: pos.regionId,
    tileX: pos.tileX,
    tileY: pos.tileY,
    ...(pos.facing === "down" ||
    pos.facing === "left" ||
    pos.facing === "right" ||
    pos.facing === "up"
      ? { facing: pos.facing }
      : {}),
  }
}

export function canPersistWorld2dPosition(input: {
  userId: string
  ownerUserId: string | null | undefined
  isSessionPlayer: boolean
}): boolean {
  return input.ownerUserId === input.userId || input.isSessionPlayer
}

export function world2dPatch(
  pos: World2dPersistedPosition,
): Pick<ExplorePersistedState, "world2d"> {
  return { world2d: pos }
}

export function regionIdForWorld2dSave(regionId: World2dSliceRegionId): World2dSliceRegionId {
  return regionId
}