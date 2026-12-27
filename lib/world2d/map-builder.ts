import {
  CHUNK_GRID,
  LOGICAL_TILE_PX,
  REGION_COLS,
  REGION_ROWS,
  SCENE_COLS,
  SCENE_ROWS,
} from "@/lib/world2d/constants"
import {
  assertSpawnOnWalkable,
  emptyRegionCollision,
  isWalkableTile,
  normPointToSceneTile,
  sceneTileToRegionTile,
  stampWalkableOntoRegion,
  standAtToRegionTile,
  validateWalkableDimensions,
} from "@/lib/world2d/collision-grid"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import {
  collisionGridFromTiledMap,
  regionTiledMap,
  spawnsFromTiledMap,
} from "@/lib/world2d/map-objects"
import { fallbackSpawnTiles } from "@/lib/world2d/spawn"
import type {
  CollisionGrid,
  LoadedWorldRegion,
  WorldRegionChunk,
  WorldRegionHotspotRef,
  WorldRegionJson,
} from "@/lib/world2d/types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { isWalkableCell } from "@/lib/game/explore/schema"

export function chunkOriginTiles(chunkX: number, chunkY: number): { baseCol: number; baseRow: number } {
  return { baseCol: chunkX * SCENE_COLS, baseRow: chunkY * SCENE_ROWS }
}

export function buildCollisionForRegion(
  region: Pick<WorldRegionJson, "chunks" | "width" | "height"> &
    Partial<Pick<WorldRegionJson, "regionId">>,
  scenesByLocationId: Map<string, ExploreScene>,
): CollisionGrid {
  if (region.regionId === "harbor_estuary" || region.regionId === "rivervale") {
    return collisionGridFromTiledMap(regionTiledMap(region.regionId))
  }
  let grid = emptyRegionCollision()
  for (const chunk of region.chunks) {
    const scene = scenesByLocationId.get(chunk.locationId)
    if (!scene?.walkable?.length) continue
    if (!validateWalkableDimensions(scene.walkable)) {
      throw new Error(`world2d_invalid_walkable:${chunk.locationId}`)
    }
    grid = stampWalkableOntoRegion(grid, scene.walkable, chunk.chunkX, chunk.chunkY)
  }
  return grid
}

export function hotspotRefsFromScene(
  scene: ExploreScene,
  chunk: WorldRegionChunk,
): WorldRegionHotspotRef[] {
  return scene.hotspots.map((hs) => {
    const stand = standAtToRegionTile(hs.standAt.x, hs.standAt.y, chunk.chunkX, chunk.chunkY)
    return {
      hotspotId: canonicalHotspotId(hs.id),
      locationId: scene.locationId,
      tileX: stand.tileX,
      tileY: stand.tileY,
      standTileX: stand.standTileX,
      standTileY: stand.standTileY,
    }
  })
}

export function mergeHotspotsFromScenes(
  region: WorldRegionJson,
  scenesByLocationId: Map<string, ExploreScene>,
): WorldRegionHotspotRef[] {
  const fromScenes: WorldRegionHotspotRef[] = []
  for (const chunk of region.chunks) {
    const scene = scenesByLocationId.get(chunk.locationId)
    if (scene) fromScenes.push(...hotspotRefsFromScene(scene, chunk))
  }
  const byId = new Map(fromScenes.map((h) => [h.hotspotId, h]))
  for (const authored of region.hotspots) {
    byId.set(canonicalHotspotId(authored.hotspotId), {
      ...authored,
      hotspotId: canonicalHotspotId(authored.hotspotId),
    })
  }
  return [...byId.values()]
}

export function validateRegionAgainstScenes(
  region: WorldRegionJson,
  scenesByLocationId: Map<string, ExploreScene>,
): string[] {
  const errors: string[] = []
  if (region.tileSize !== LOGICAL_TILE_PX) errors.push(`tileSize must be ${LOGICAL_TILE_PX}`)
  if (region.width !== REGION_COLS || region.height !== REGION_ROWS) {
    errors.push(`region dimensions must be ${REGION_COLS}x${REGION_ROWS}`)
  }
  for (const chunk of region.chunks) {
    if (chunk.chunkX < 0 || chunk.chunkX >= CHUNK_GRID || chunk.chunkY < 0 || chunk.chunkY >= CHUNK_GRID) {
      errors.push(`chunk out of 3x3 grid:${chunk.locationId}`)
    }
    const scene = scenesByLocationId.get(chunk.locationId)
    if (!scene) {
      errors.push(`missing_scene:${chunk.locationId}`)
      continue
    }
    for (const hs of scene.hotspots) {
      const cell = normPointToSceneTile(hs.standAt.x, hs.standAt.y)
      if (!isWalkableCell(scene.walkable, cell.row, cell.col)) {
        errors.push(`hotspot_blocked:${scene.locationId}:${hs.id}`)
      }
    }
  }
  const collision = buildCollisionForRegion(region, scenesByLocationId)
  for (const [key, spawn] of Object.entries(region.spawns)) {
    try {
      assertSpawnOnWalkable(collision, spawn.tileX, spawn.tileY)
    } catch {
      errors.push(`spawn_blocked:${key}`)
    }
  }
  for (const warp of region.warps) {
    if (!isWalkableTile(collision, warp.tileX, warp.tileY)) {
      errors.push(`warp_blocked:${warp.id}`)
    }
  }
  return errors
}

export function loadWorldRegion(
  json: WorldRegionJson,
  scenesByLocationId: Map<string, ExploreScene>,
): LoadedWorldRegion {
  const map = regionTiledMap(json.regionId)
  const collision = collisionGridFromTiledMap(map)
  const spawns = { ...json.spawns, ...spawnsFromTiledMap(map) }
  const hotspots = mergeHotspotsFromScenes(json, scenesByLocationId)
  const errors = validateRegionAgainstScenes({ ...json, spawns }, scenesByLocationId)
  if (errors.length) {
    throw new Error(`world2d_region_invalid:${json.regionId}:${errors.join(",")}`)
  }
  return { ...json, spawns, hotspots, collision }
}

/** Deterministic fallback spawn for a slice region. Play uses the seeded picker. */
export function defaultSpawnTiles(
  regionId: "harbor_estuary" | "rivervale" = "harbor_estuary",
): { tileX: number; tileY: number } {
  return fallbackSpawnTiles(regionId)
}

/** Harbor default spawn from the authored map object, validated against collision and water. */
export function harborDefaultSpawnTiles(): { tileX: number; tileY: number } {
  return defaultSpawnTiles("harbor_estuary")
}

export function spawnFromSceneNorm(
  x: number,
  y: number,
  chunkX: number,
  chunkY: number,
): { tileX: number; tileY: number } {
  const { col, row } = normPointToSceneTile(x, y)
  return sceneTileToRegionTile(col, row, chunkX, chunkY)
}

export function tilesForTiledGround(collision: CollisionGrid): number[] {
  const data: number[] = []
  for (let row = 0; row < collision.rows; row++) {
    for (let col = 0; col < collision.cols; col++) {
      data.push(collision.walkable[row]?.[col] ? 2 : 1)
    }
  }
  return data
}