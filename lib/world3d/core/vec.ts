import type { Vec3 } from "@/lib/world3d/types"

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return [x, y, z]
}

export function cloneVec3(v: Vec3): Vec3 {
  return [v[0], v[1], v[2]]
}

export function addVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

export function subVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

export function scaleVec3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s]
}

export function lengthSqXZ(v: Vec3): number {
  return v[0] * v[0] + v[2] * v[2]
}

export function lengthXZ(v: Vec3): number {
  return Math.hypot(v[0], v[2])
}

export function distanceXZ(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2])
}

export function distance3(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt))
}

export function dampVec3(current: Vec3, target: Vec3, lambda: number, dt: number): Vec3 {
  return [
    damp(current[0], target[0], lambda, dt),
    damp(current[1], target[1], lambda, dt),
    damp(current[2], target[2], lambda, dt),
  ]
}

export function normalizeXZ(v: Vec3): Vec3 {
  const len = lengthXZ(v)
  if (len < 1e-6) return [0, 0, 0]
  return [v[0] / len, 0, v[2] / len]
}

export function yawFromDirection(dx: number, dz: number): number {
  return Math.atan2(dx, dz)
}

export function toRecast(v: Vec3): { x: number; y: number; z: number } {
  return { x: v[0], y: v[1], z: v[2] }
}

export function fromRecast(v: { x: number; y: number; z: number }): Vec3 {
  return [v.x, v.y, v.z]
}
