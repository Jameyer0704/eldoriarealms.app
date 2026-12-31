import type { ListenerPose, Vec3Like } from "./types"

export const POSITIONAL_MAX_DISTANCE = 24

export function asXyz(value: Vec3Like): [number, number, number] {
  if (Array.isArray(value)) return [value[0] ?? 0, value[1] ?? 0, value[2] ?? 0]
  const point = value as { x: number; y: number; z: number }
  return [point.x ?? 0, point.y ?? 0, point.z ?? 0]
}

export function distanceGain(distance: number, radius = POSITIONAL_MAX_DISTANCE): number {
  if (radius <= 0) return 0
  if (distance <= 0) return 1
  if (distance >= radius) return 0
  const t = 1 - distance / radius
  return t * t
}

export function distanceBetween(a: Vec3Like, b: Vec3Like): number {
  const [ax, ay, az] = asXyz(a)
  const [bx, by, bz] = asXyz(b)
  const dx = ax - bx
  const dy = ay - by
  const dz = az - bz
  return Math.hypot(dx, dy, dz)
}

type CameraLike = {
  matrixWorld?: { elements?: ArrayLike<number> }
  getWorldPosition?: (target: { x: number; y: number; z: number }) => unknown
  getWorldDirection?: (target: { x: number; y: number; z: number }) => unknown
  position?: { x: number; y: number; z: number }
}

export function listenerPoseFromCamera(camera: CameraLike): ListenerPose {
  const position = { x: 0, y: 0, z: 0 }
  const forward = { x: 0, y: 0, z: -1 }
  if (typeof camera.getWorldPosition === "function") camera.getWorldPosition(position)
  else if (camera.position) {
    position.x = camera.position.x
    position.y = camera.position.y
    position.z = camera.position.z
  }
  if (typeof camera.getWorldDirection === "function") camera.getWorldDirection(forward)
  else if (camera.matrixWorld?.elements) {
    const e = camera.matrixWorld.elements
    forward.x = -(e[8] ?? 0)
    forward.y = -(e[9] ?? 0)
    forward.z = -(e[10] ?? -1)
  }
  return {
    position: [position.x, position.y, position.z],
    forward: [forward.x, forward.y, forward.z],
    up: [0, 1, 0],
  }
}
