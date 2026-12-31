import type { Vec3 } from "@/lib/world3d/types"
import { clamp, damp, dampVec3 } from "@/lib/world3d/core/vec"

export interface CameraRigState {
  azimuth: number
  elevation: number
  distance: number
  target: Vec3
}

export interface CameraRigConfig {
  minDistance: number
  maxDistance: number
  minElevation: number
  maxElevation: number
  followLambda: number
  zoomLambda: number
  defaultAzimuth: number
  defaultElevation: number
  defaultDistance: number
}

export const ISO_CAMERA_DEFAULTS: CameraRigConfig = {
  minDistance: 8,
  maxDistance: 36,
  minElevation: 0.48,
  maxElevation: 1.12,
  followLambda: 4.2,
  zoomLambda: 8,
  defaultAzimuth: Math.PI * 0.28,
  defaultElevation: 0.7,
  defaultDistance: 18,
}

/** Keep the hero in the play view, with a light bias toward the nearest talkable actor. */
export function framePlayCameraTarget(
  player: Vec3,
  actors: { kind: string; position: Vec3 }[] = [],
  radius = 8.5,
): Vec3 {
  let nearest: { position: Vec3; dist: number } | null = null
  for (const actor of actors) {
    if (actor.kind === "player") continue
    const dx = actor.position[0] - player[0]
    const dz = actor.position[2] - player[2]
    const dist = Math.hypot(dx, dz)
    if (dist > radius) continue
    if (!nearest || dist < nearest.dist) nearest = { position: actor.position, dist }
  }
  if (!nearest) return [player[0], player[1], player[2]]
  const pull = 0.22
  return [
    player[0] + (nearest.position[0] - player[0]) * pull,
    player[1],
    player[2] + (nearest.position[2] - player[2]) * pull,
  ]
}

export function playCameraDistance(width: number): number {
  return width > 0 && width <= 640 ? 8.1 : 7.6
}

export const PLAY_CAMERA_ELEVATION = 0.5

export function createCameraRigState(
  spawn: Vec3,
  config: CameraRigConfig = ISO_CAMERA_DEFAULTS,
): CameraRigState {
  return {
    azimuth: config.defaultAzimuth,
    elevation: config.defaultElevation,
    distance: config.defaultDistance,
    target: [spawn[0], spawn[1] + 1.05, spawn[2]],
  }
}

export function orbitCamera(state: CameraRigState, dAzimuth: number, dElevation: number, config = ISO_CAMERA_DEFAULTS): CameraRigState {
  return {
    ...state,
    azimuth: state.azimuth + dAzimuth,
    elevation: clamp(state.elevation + dElevation, config.minElevation, config.maxElevation),
  }
}

export function zoomCamera(state: CameraRigState, delta: number, config = ISO_CAMERA_DEFAULTS): CameraRigState {
  return {
    ...state,
    distance: clamp(state.distance + delta, config.minDistance, config.maxDistance),
  }
}

export function followTargetPoint(player: Vec3): Vec3 {
  return [player[0], player[1] + 1.05, player[2]]
}

export function stepCameraFollow(
  state: CameraRigState,
  player: Vec3,
  dt: number,
  config = ISO_CAMERA_DEFAULTS,
): CameraRigState {
  return {
    ...state,
    target: dampVec3(state.target, followTargetPoint(player), config.followLambda, dt),
  }
}

export function cameraWorldPosition(state: CameraRigState): Vec3 {
  const horiz = Math.cos(state.elevation) * state.distance
  return [
    state.target[0] + Math.sin(state.azimuth) * horiz,
    state.target[1] + Math.sin(state.elevation) * state.distance,
    state.target[2] + Math.cos(state.azimuth) * horiz,
  ]
}

export function cameraForwardXZ(state: CameraRigState): Vec3 {
  return [-Math.sin(state.azimuth), 0, -Math.cos(state.azimuth)]
}

export function cameraRightXZ(state: CameraRigState): Vec3 {
  return [Math.cos(state.azimuth), 0, -Math.sin(state.azimuth)]
}

export function dampDistance(current: number, target: number, dt: number, config = ISO_CAMERA_DEFAULTS): number {
  return damp(current, target, config.zoomLambda, dt)
}
