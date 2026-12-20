import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import { isWalkableCell, normToWalkCell } from "@/lib/game/explore/walk-grid"
import type { ExploreTargetKind } from "@/lib/game/explore/action-types"

export function hotspotTargetKind(hotspot: ExploreHotspot): ExploreTargetKind {
  switch (hotspot.type) {
    case "npc":
      return "npc"
    case "door":
      return "door"
    case "loot":
      return "loot"
    case "container":
      return "container"
    case "shop":
      return "shop"
    case "enemy":
      return "enemy"
    default:
      return "object"
  }
}

export function targetIdForHotspot(hotspot: ExploreHotspot): string {
  return hotspot.refId ?? hotspot.id
}

export function isStandAtWalkable(scene: ExploreScene, hotspot: ExploreHotspot): boolean {
  const { row, col } = normToWalkCell(hotspot.standAt.x, hotspot.standAt.y)
  return isWalkableCell(scene.walkable, row, col)
}

export function rejectNonWalkableHotspot(scene: ExploreScene, hotspot: ExploreHotspot): string | null {
  if (!isStandAtWalkable(scene, hotspot)) {
    return "That spot is blocked. You cannot reach it on the walk grid."
  }
  return null
}