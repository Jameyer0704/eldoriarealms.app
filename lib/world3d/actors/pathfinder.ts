import type { Vec3 } from "@/lib/world3d/types"

/** Injected by E1. Do not import navmesh modules from this workstream. */
export interface Pathfinder {
  findPath(from: Vec3, to: Vec3): Vec3[]
}

export function straightLinePath(_from: Vec3, to: Vec3): Vec3[] {
  return [to]
}

export function resolvePath(
  pathfinder: Pathfinder | null | undefined,
  from: Vec3,
  to: Vec3,
): Vec3[] {
  if (!pathfinder) return straightLinePath(from, to)
  try {
    const path = pathfinder.findPath(from, to)
    if (!path || path.length === 0) return straightLinePath(from, to)
    return path
  } catch {
    return straightLinePath(from, to)
  }
}

export function distance2(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0]
  const dz = a[2] - b[2]
  return Math.hypot(dx, dz)
}

export function vec3(x: number, y: number, z: number): Vec3 {
  return [x, y, z]
}

export function copyVec3(v: Vec3): Vec3 {
  return [v[0], v[1], v[2]]
}

export function yawToward(from: Vec3, to: Vec3): number {
  return Math.atan2(to[0] - from[0], to[2] - from[2])
}

export function lerpAngle(from: number, to: number, t: number): number {
  let delta = to - from
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  return from + delta * t
}
