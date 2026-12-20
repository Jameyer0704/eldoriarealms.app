import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { canonicalHotspotId, canonicalNpcId, hotspotIdForCanonicalNpc } from "@/lib/world2d/hotspot-ids"
import { tiledObjectTile } from "@/lib/world2d/map-objects"
import {
  collisionGridFromMap,
  mapTileWidth,
  objectFeetLogical,
  objectProps,
  objectType,
  propBool,
  propString,
  propStringAny,
  resolveTiledObjects,
  type TiledObjectLike,
} from "@/lib/world2d/npc/tiled"

export type InteractKind = "npc" | "quest_giver" | "door" | "travel" | "sign" | "chest" | "hotspot"

export type Interactable = {
  id: string
  kind: InteractKind
  x: number
  y: number
  label: string
  npcId?: string
  questId?: string
  hotspotId?: string
  area?: string
  questGiver?: boolean
  text?: string
  lootId?: string
  once?: boolean
  locked?: boolean
  targetMap?: string
  targetSpawn?: string
  tileX?: number
  tileY?: number
  standTileX?: number
  standTileY?: number
}

function attachStandTile(item: Interactable, map: unknown, obj: TiledObjectLike): void {
  const tileW = mapTileWidth(map)
  const tile =
    typeof obj.x === "number" && typeof obj.y === "number"
      ? tileW === 64
        ? tiledObjectTile(obj.x, obj.y, tileW)
        : { tileX: Math.floor(obj.x / tileW), tileY: Math.floor(obj.y / tileW) }
      : {
          tileX: Math.floor(item.x / LOGICAL_TILE_PX),
          tileY: Math.floor((item.y - 1) / LOGICAL_TILE_PX),
        }
  item.tileX = tile.tileX
  item.tileY = tile.tileY
  const grid = collisionGridFromMap(map)
  const walkable = (x: number, y: number) => Boolean(grid.walkable[y]?.[x])
  if (walkable(tile.tileX, tile.tileY) || grid.cols === 0) {
    item.standTileX = tile.tileX
    item.standTileY = tile.tileY
    return
  }
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const) {
    if (walkable(tile.tileX + dx, tile.tileY + dy)) {
      item.standTileX = tile.tileX + dx
      item.standTileY = tile.tileY + dy
      return
    }
  }
  item.standTileX = tile.tileX
  item.standTileY = tile.tileY
}

const KINDS = new Set<InteractKind>([
  "npc",
  "quest_giver",
  "door",
  "travel",
  "sign",
  "chest",
  "hotspot",
])

export function parseInteractables(map: unknown, objects: unknown): Interactable[] {
  const out: Interactable[] = []
  const npcIndex = new Map<string, number>()
  let i = 0
  for (const obj of resolveTiledObjects(map, objects) as TiledObjectLike[]) {
    const rawKind = objectType(obj)
    const kind = (rawKind === "warp" ? "travel" : rawKind) as InteractKind
    if (!KINDS.has(kind)) continue
    const props = objectProps(obj)
    const feet = objectFeetLogical(map, obj)
    const id = obj.name || String(obj.id ?? `${kind}-${i++}`)
    const base: Interactable = {
      id,
      kind,
      x: feet.x,
      y: feet.y,
      label: propString(props, "label") || obj.name || kind,
    }
    if (kind === "npc" || kind === "quest_giver") {
      base.npcId = canonicalNpcId(propStringAny(props, ["npc_id", "npcId"]) || obj.name || id)
      base.questId = propStringAny(props, ["quest_id", "questId"]) || undefined
      base.area = propStringAny(props, ["area", "location_id", "locationId"]) || undefined
      const hotspotProp = propStringAny(props, ["hotspot_id", "hotspotId"])
      base.hotspotId = hotspotProp ? canonicalHotspotId(hotspotProp) : hotspotIdForCanonicalNpc(base.npcId)
      const seen = npcIndex.get(base.npcId)
      if (seen !== undefined) {
        const prev = out[seen]!
        prev.questGiver = prev.kind === "quest_giver" || kind === "quest_giver"
        if (kind === "quest_giver") prev.kind = "quest_giver"
        prev.questId = prev.questId ?? base.questId
        prev.area = prev.area ?? base.area
        prev.hotspotId = prev.hotspotId ?? base.hotspotId
        continue
      }
      npcIndex.set(base.npcId, out.length)
    } else if (kind === "door") {
      base.targetMap = propStringAny(props, ["target_map", "targetMap", "toRegionId", "locationId"])
      base.targetSpawn = propStringAny(props, ["target_spawn", "targetSpawn", "toSpawnKey"])
      base.locked = propBool(props, "locked", false)
      base.label = propString(props, "label") || obj.name || "Door"
      attachStandTile(base, map, obj)
      const hotspotProp =
        propStringAny(props, ["hotspot_id", "hotspotId"]) ||
        (obj.name?.startsWith("hs-") ? obj.name : "")
      if (hotspotProp) base.hotspotId = canonicalHotspotId(hotspotProp)
    } else if (kind === "travel") {
      base.targetMap = propStringAny(props, ["target_map", "targetMap", "toRegionId", "locationId"])
      base.targetSpawn = propStringAny(props, ["target_spawn", "targetSpawn", "toSpawnKey"])
      base.label = propString(props, "label") || obj.name || "Travel"
      attachStandTile(base, map, obj)
      const hotspotProp =
        propStringAny(props, ["hotspot_id", "hotspotId", "exitHotspotId"]) ||
        (obj.name?.startsWith("hs-") ? obj.name : "")
      if (hotspotProp) base.hotspotId = canonicalHotspotId(hotspotProp)
    } else if (kind === "sign") {
      base.text = propString(props, "text") || obj.name || ""
      base.label = base.text || "Sign"
    } else if (kind === "chest") {
      base.lootId = propStringAny(props, ["loot_id", "lootId"]) || obj.name || id
      base.once = propBool(props, "once", true)
    } else if (kind === "hotspot") {
      base.hotspotId = canonicalHotspotId(propStringAny(props, ["hotspot_id", "hotspotId"]) || obj.name || id)
      base.label = propString(props, "label") || base.hotspotId
    }
    out.push(base)
  }
  return out
}

export type PromptVerb = "Talk" | "Open" | "Read" | "Enter"

export function promptVerbFor(kind: InteractKind, locked = false): PromptVerb {
  if (kind === "chest") return "Open"
  if (kind === "sign") return "Read"
  if (kind === "door" || kind === "travel") return "Enter"
  if (kind === "hotspot") return "Read"
  if (locked) return "Enter"
  return "Talk"
}

export function markerFrameFor(
  item: Interactable,
  opts?: { night?: boolean; questKind?: "available" | "in-progress" | "turn-in" | null },
): string {
  const tod = opts?.night ? "night" : "day"
  if (item.kind === "door") return item.locked ? `door-locked-${tod}` : `door-entrance-${tod}`
  if (item.kind === "travel") return `door-threshold-${tod}`
  if (item.kind === "quest_giver") {
    const q = opts?.questKind ?? "available"
    return `quest-marker-${q}`
  }
  if (item.kind === "sign" || item.kind === "hotspot") return `inspect-${tod}`
  if (item.kind === "chest") return `interact-sparkle-${tod}-0`
  return "talk-bubble"
}
