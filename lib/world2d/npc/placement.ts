import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import { canonicalNpcId, npcIdsEquivalent } from "@/lib/world2d/hotspot-ids"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import type { ParsedNpcSpawn } from "@/lib/world2d/npc/parse"
import { mapTileWidth } from "@/lib/world2d/npc/tiled"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

const HARBOR_NPC_IDS = new Set([
  "ysra-venn",
  "orren-vale",
  "miri-lark",
  "cael-maren",
  "mara",
  "corwin-tamsell",
  "nerissa-tide",
  "pell-ashby",
  "nyx-arden",
  "dame-ilsa-brennick",
])

const RIVERVALE_NPC_IDS = new Set([
  "kael-thornmantle",
  "isyra-vale",
  "gran-hesk",
  "prior-aldrin",
  "tomas-briar",
  "seraphine-dumont",
])

function mapSize(map: unknown): { width: number; height: number } | null {
  if (!map || typeof map !== "object") return null
  const rec = map as { width?: number; height?: number }
  if (typeof rec.width === "number" && typeof rec.height === "number") {
    return { width: rec.width, height: rec.height }
  }
  return null
}

/** Region maps are 96×54. Interiors stay on parsed object feet. */
export function sliceRegionIdForNpcMap(
  map: unknown,
  spawns: readonly Pick<ParsedNpcSpawn, "npcId">[],
): World2dSliceRegionId | null {
  const size = mapSize(map)
  if (size && (size.width !== 96 || size.height !== 54)) return null
  if (map && typeof map === "object" && ("tilewidth" in map || "tileWidth" in map) && mapTileWidth(map) !== 64) {
    return null
  }
  const ids = spawns.map((spawn) => canonicalNpcId(spawn.npcId))
  if (ids.some((id) => HARBOR_NPC_IDS.has(id))) return "harbor_estuary"
  if (ids.some((id) => RIVERVALE_NPC_IDS.has(id))) return "rivervale"
  return null
}

/** Place region NPCs on Lyra map-object tiles from mapObjectPositions. */
export function placeNpcSpawnsFromMapObjects(
  map: unknown,
  spawns: ParsedNpcSpawn[],
): ParsedNpcSpawn[] {
  const regionId = sliceRegionIdForNpcMap(map, spawns)
  if (!regionId) return spawns
  const positions = mapObjectPositions(regionId).npcs
  return spawns.map((spawn) => {
    const hit = positions.find((row) => npcIdsEquivalent(row.npcId ?? row.name, spawn.npcId))
    if (!hit) return spawn
    const feet = tileCenterPx(hit.tileX, hit.tileY)
    return { ...spawn, x: feet.x, y: feet.y }
  })
}

export function logicalFeetFromMapObjectTile(tileX: number, tileY: number): { x: number; y: number } {
  return {
    x: tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
    y: tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
  }
}
