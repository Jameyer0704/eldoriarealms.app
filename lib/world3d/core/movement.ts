import type { Vec3 } from "@/lib/world3d/types"
import { distanceXZ, lengthXZ, normalizeXZ, yawFromDirection } from "@/lib/world3d/core/vec"

export const WALK_SPEED = 3.35
export const RUN_SPEED = 5.4
export const ARRIVE_EPSILON = 0.18
/** Cap hitch frames so a stalled tab does not teleport, while still walking through slow frames. */
export const SIM_DT_CAP = 0.12

export interface MoverState {
  position: Vec3
  facing: number
  moving: boolean
  path: Vec3[]
  pathIndex: number
}

export function createMover(spawn: Vec3, facing = 0): MoverState {
  return {
    position: [spawn[0], spawn[1], spawn[2]],
    facing,
    moving: false,
    path: [],
    pathIndex: 0,
  }
}

export function setPath(mover: MoverState, path: Vec3[]): MoverState {
  if (path.length === 0) {
    return { ...mover, path: [], pathIndex: 0, moving: false }
  }
  return { ...mover, path, pathIndex: 0, moving: true }
}

export function clearPath(mover: MoverState): MoverState {
  return { ...mover, path: [], pathIndex: 0, moving: false }
}

export function stepAlongPath(mover: MoverState, dt: number, speed: number): MoverState {
  if (mover.path.length === 0) return { ...mover, moving: false }
  let index = mover.pathIndex
  let pos = mover.position
  let remaining = speed * dt
  let facing = mover.facing

  while (remaining > 0 && index < mover.path.length) {
    const waypoint = mover.path[index]!
    const dx = waypoint[0] - pos[0]
    const dz = waypoint[2] - pos[2]
    const dist = Math.hypot(dx, dz)
    if (dist <= ARRIVE_EPSILON) {
      pos = [waypoint[0], waypoint[1], waypoint[2]]
      index += 1
      continue
    }
    facing = yawFromDirection(dx, dz)
    if (dist <= remaining) {
      pos = [waypoint[0], waypoint[1], waypoint[2]]
      remaining -= dist
      index += 1
    } else {
      const t = remaining / dist
      pos = [pos[0] + dx * t, waypoint[1], pos[2] + dz * t]
      remaining = 0
    }
  }

  const done = index >= mover.path.length
  return {
    position: pos,
    facing,
    moving: !done,
    path: done ? [] : mover.path,
    pathIndex: done ? 0 : index,
  }
}

export function stepDirect(mover: MoverState, direction: Vec3, dt: number, speed: number): MoverState {
  const mag = lengthXZ(direction)
  if (mag < 0.04) return { ...mover, moving: false, path: [], pathIndex: 0 }
  const n = normalizeXZ(direction)
  const step = speed * dt * Math.min(1, mag)
  const next: Vec3 = [mover.position[0] + n[0] * step, mover.position[1], mover.position[2] + n[2] * step]
  return {
    position: next,
    facing: yawFromDirection(n[0], n[2]),
    moving: true,
    path: [],
    pathIndex: 0,
  }
}

export function remainingPathDistance(mover: MoverState): number {
  if (mover.path.length === 0) return 0
  let dist = distanceXZ(mover.position, mover.path[mover.pathIndex] ?? mover.position)
  for (let i = mover.pathIndex; i < mover.path.length - 1; i++) {
    dist += distanceXZ(mover.path[i]!, mover.path[i + 1]!)
  }
  return dist
}
