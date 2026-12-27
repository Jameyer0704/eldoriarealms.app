import type { WalkDirection } from "@/lib/world2d/constants"

export const PLAYER_MAX_SPEED = 118
export const PLAYER_RUN_SPEED = 177
export const PLAYER_ACCEL = 780
export const PLAYER_DECEL = 980
export const PLAYER_FRICTION = PLAYER_DECEL
export const PLAYER_PATH_ARRIVE_PX = 5

export type Vec2 = { x: number; y: number }

export function playerMoveSpeed(running: boolean): number {
  return running ? PLAYER_RUN_SPEED : PLAYER_MAX_SPEED
}

export function normalizeMoveVector(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y)
  if (len < 1e-6) return { x: 0, y: 0 }
  if (len <= 1) return { x, y }
  return { x: x / len, y: y / len }
}

export function facingFromVector(x: number, y: number, fallback: WalkDirection): WalkDirection {
  if (Math.abs(x) < 1e-4 && Math.abs(y) < 1e-4) return fallback
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? "left" : "right"
  return y < 0 ? "up" : "down"
}

function approach(current: number, target: number, maxDelta: number): number {
  const delta = target - current
  if (Math.abs(delta) <= maxDelta) return target
  return current + Math.sign(delta) * maxDelta
}

/** Accelerate toward the desired velocity, or decelerate to rest when idle. */
export function integrateVelocity(
  current: Vec2,
  desiredDir: Vec2,
  dtSeconds: number,
  maxSpeed = PLAYER_MAX_SPEED,
  accel = PLAYER_ACCEL,
  decel = PLAYER_DECEL,
): Vec2 {
  const dt = Math.max(0, dtSeconds)
  const dir = normalizeMoveVector(desiredDir.x, desiredDir.y)
  const moving = dir.x !== 0 || dir.y !== 0
  const target = moving ? { x: dir.x * maxSpeed, y: dir.y * maxSpeed } : { x: 0, y: 0 }
  const rate = moving ? accel : decel
  const maxDelta = rate * dt
  return {
    x: approach(current.x, target.x, maxDelta),
    y: approach(current.y, target.y, maxDelta),
  }
}

export function stepPosition(pos: Vec2, velocity: Vec2, dtSeconds: number): Vec2 {
  return {
    x: pos.x + velocity.x * dtSeconds,
    y: pos.y + velocity.y * dtSeconds,
  }
}

export function pathSteerVector(
  from: Vec2,
  waypoint: Vec2,
  arrivePx = PLAYER_PATH_ARRIVE_PX,
): Vec2 {
  const dx = waypoint.x - from.x
  const dy = waypoint.y - from.y
  const dist = Math.hypot(dx, dy)
  if (dist <= arrivePx) return { x: 0, y: 0 }
  return { x: dx / dist, y: dy / dist }
}
