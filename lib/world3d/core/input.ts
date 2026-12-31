import type { Vec3 } from "@/lib/world3d/types"
import { cameraForwardXZ, cameraRightXZ, type CameraRigState } from "@/lib/world3d/core/camera"
import { lengthXZ, normalizeXZ } from "@/lib/world3d/core/vec"

export interface MoveAxes {
  x: number
  z: number
}

export interface KeyState {
  forward: boolean
  back: boolean
  left: boolean
  right: boolean
  run: boolean
}

export const EMPTY_KEYS: KeyState = {
  forward: false,
  back: false,
  left: false,
  right: false,
  run: false,
}

export function axesFromKeys(keys: KeyState): MoveAxes {
  return {
    x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    z: (keys.forward ? 1 : 0) - (keys.back ? 1 : 0),
  }
}

export function axesFromJoystick(nx: number, ny: number, deadzone = 0.12): MoveAxes {
  const mag = Math.hypot(nx, ny)
  if (mag < deadzone) return { x: 0, z: 0 }
  const scale = Math.min(1, (mag - deadzone) / (1 - deadzone)) / mag
  return { x: nx * scale, z: -ny * scale }
}

export function combineAxes(a: MoveAxes, b: MoveAxes): MoveAxes {
  const x = a.x + b.x
  const z = a.z + b.z
  const mag = Math.hypot(x, z)
  if (mag > 1) return { x: x / mag, z: z / mag }
  return { x, z }
}

export function cameraRelativeMove(axes: MoveAxes, camera: CameraRigState): Vec3 {
  const forward = cameraForwardXZ(camera)
  const right = cameraRightXZ(camera)
  const world: Vec3 = [
    right[0] * axes.x + forward[0] * axes.z,
    0,
    right[2] * axes.x + forward[2] * axes.z,
  ]
  const n = normalizeXZ(world)
  const mag = Math.min(1, Math.hypot(axes.x, axes.z))
  return [n[0] * mag, 0, n[2] * mag]
}

export function isMoving(axes: MoveAxes): boolean {
  return lengthXZ([axes.x, 0, axes.z]) > 0.04
}

export function applyKey(keys: KeyState, code: string, down: boolean): KeyState {
  switch (code) {
    case "KeyW":
    case "ArrowUp":
      return { ...keys, forward: down }
    case "KeyS":
    case "ArrowDown":
      return { ...keys, back: down }
    case "KeyA":
    case "ArrowLeft":
      return { ...keys, left: down }
    case "KeyD":
    case "ArrowRight":
      return { ...keys, right: down }
    case "ShiftLeft":
    case "ShiftRight":
      return { ...keys, run: down }
    default:
      return keys
  }
}

export function joystickVisible(viewport: { width: number; height: number; coarsePointer: boolean }): boolean {
  if (viewport.coarsePointer) return true
  return viewport.width <= 820 || viewport.height <= 500
}

export const TAP_DRAG_THRESHOLD_PX = 9
