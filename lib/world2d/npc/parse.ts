import {
  objectFeetLogical,
  objectProps,
  objectType,
  parsePathTiles,
  propNumberAny,
  propStringAny,
  resolveTiledObjects,
  type TilePoint,
  type TiledObjectLike,
} from "@/lib/world2d/npc/tiled"
import type { NpcBehaviorKind } from "@/lib/world2d/npc/behavior"
import { canonicalHotspotId, canonicalNpcId, hotspotIdForCanonicalNpc } from "@/lib/world2d/hotspot-ids"

export type ParsedNpcSpawn = {
  npcId: string
  sprite: string
  behavior: NpcBehaviorKind
  radiusTiles: number
  path: TilePoint[]
  x: number
  y: number
  questId?: string
  questGiver: boolean
  hotspotId: string
  area?: string
}

function behaviorOf(raw: string): NpcBehaviorKind {
  const v = raw.trim().toLowerCase()
  if (v === "wander" || v === "patrol" || v === "idle") return v
  return "idle"
}

export function parseNpcSpawns(map: unknown, objects: unknown): ParsedNpcSpawn[] {
  const byId = new Map<string, ParsedNpcSpawn>()
  for (const obj of resolveTiledObjects(map, objects) as TiledObjectLike[]) {
    const type = objectType(obj)
    if (type !== "npc" && type !== "quest_giver") continue
    const props = objectProps(obj)
    const rawId = propStringAny(props, ["npc_id", "npcId"]) || obj.name || ""
    if (!rawId) continue
    const npcId = canonicalNpcId(rawId)
    const feet = objectFeetLogical(map, obj)
    const path = parsePathTiles(propStringAny(props, ["path"]), map)
    // Region map NPCs ship with npcId only. Missing behavior wanders; quest givers stay idle.
    const behavior =
      type === "quest_giver" ? "idle" : behaviorOf(propStringAny(props, ["behavior"], "wander"))
    const hotspotProp = propStringAny(props, ["hotspot_id", "hotspotId"])
    const next: ParsedNpcSpawn = {
      npcId,
      sprite: propStringAny(props, ["sprite"]),
      behavior: behavior === "patrol" && path.length === 0 ? "idle" : behavior,
      radiusTiles: propNumberAny(props, ["radius_tiles", "radiusTiles"], behavior === "wander" ? 3 : 0),
      path,
      x: feet.x,
      y: feet.y,
      questId: propStringAny(props, ["quest_id", "questId"]) || undefined,
      questGiver: type === "quest_giver",
      hotspotId: hotspotProp ? canonicalHotspotId(hotspotProp) : hotspotIdForCanonicalNpc(npcId),
      area: propStringAny(props, ["area", "location_id", "locationId"]) || undefined,
    }
    const existing = byId.get(npcId)
    if (!existing) {
      byId.set(npcId, next)
      continue
    }
    existing.questGiver = existing.questGiver || next.questGiver
    existing.questId = existing.questId ?? next.questId
    existing.sprite = existing.sprite || next.sprite
    existing.area = existing.area ?? next.area
    if (existing.behavior === "idle" && next.behavior !== "idle") {
      existing.behavior = next.behavior
      existing.radiusTiles = next.radiusTiles
      existing.path = next.path
    }
  }
  return [...byId.values()]
}
