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
/** Keep the 44px hit boxes separate. Only move the indicator, never the walk destination. */
export function markerPositions(hotspots: ExploreHotspot[], width: number, height: number) {
  const placed: { x: number; y: number }[] = []
  const inset = 28
  const spacing = 48
  for (const { shape } of hotspots) {
    const anchor = shape.kind === "circle" ? shape : { x: shape.x + shape.w / 2, y: shape.y + shape.h / 2 }
    const x = Math.max(inset, Math.min(width - inset, anchor.x * width))
    const y = Math.max(inset, Math.min(height - inset, anchor.y * height))
    let nearest = { x, y }
    let distance = Infinity
    // Candidate positions include the original center and the edges of nearby hit boxes.
    const xs = [x, ...placed.flatMap(p => [p.x - spacing, p.x + spacing])]
    const ys = [y, ...placed.flatMap(p => [p.y - spacing, p.y + spacing])]
    for (const cx of xs) {
      if (cx < inset || cx > width - inset) continue
      for (const cy of ys) {
        if (cy < inset || cy > height - inset) continue
        const d = (cx - x) ** 2 + (cy - y) ** 2
        if (d >= distance || placed.some(p => Math.abs(p.x - cx) < spacing && Math.abs(p.y - cy) < spacing)) continue
        nearest = { x: cx, y: cy }
        distance = d
      }
    }
    placed.push(nearest)
  }
  return placed
}
