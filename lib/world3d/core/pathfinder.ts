import type { Vec3 } from "@/lib/world3d/types"

/** Injectable pathfinding seam for E2 movement and E4 combat. */
export interface Pathfinder {
  findPath(from: Vec3, to: Vec3): Vec3[]
  closestPoint?(point: Vec3): Vec3 | null
}

export function straightLinePathfinder(): Pathfinder {
  return {
    findPath(from, to) {
      return [
        [from[0], from[1], from[2]],
        [to[0], to[1], to[2]],
      ]
    },
    closestPoint(point) {
      return [point[0], point[1], point[2]]
    },
  }
}
