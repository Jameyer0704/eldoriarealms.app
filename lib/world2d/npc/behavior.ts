import { LOGICAL_TILE_PX, type WalkDirection } from "@/lib/world2d/constants"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import type { CollisionGrid } from "@/lib/world2d/types"
import { pixelToTile, tileCenter, type TilePoint } from "@/lib/world2d/npc/tiled"

export type NpcBehaviorKind = "idle" | "wander" | "patrol"

export type NpcMotionMode = "idle" | "walk" | "talk"

export type NpcBehaviorState = {
  behavior: NpcBehaviorKind
  x: number
  y: number
  homeX: number
  homeY: number
  facing: WalkDirection
  mode: NpcMotionMode
  targetX: number | null
  targetY: number | null
  pathIndex: number
  pauseMs: number
  radiusTiles: number
  path: TilePoint[]
}

export type NpcBehaviorInput = {
  dtMs: number
  player: { x: number; y: number } | null
  playerRangePx: number
  collision: CollisionGrid
  rng?: () => number
  speedPxPerSec?: number
}

export const NPC_WALK_SPEED_PX = 36
export const NPC_TALK_RANGE_PX = 48
export const NPC_WANDER_PAUSE_MS = 900

export function facingToward(from: { x: number; y: number }, to: { x: number; y: number }): WalkDirection {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right"
  return dy > 0 ? "down" : "up"
}

export function createNpcBehaviorState(input: {
  behavior: NpcBehaviorKind
  x: number
  y: number
  radiusTiles?: number
  path?: TilePoint[]
  facing?: WalkDirection
}): NpcBehaviorState {
  return {
    behavior: input.behavior,
    x: input.x,
    y: input.y,
    homeX: input.x,
    homeY: input.y,
    facing: input.facing ?? "down",
    mode: "idle",
    targetX: null,
    targetY: null,
    pathIndex: 0,
    pauseMs: 400,
    radiusTiles: Math.max(0, input.radiusTiles ?? 0),
    path: input.path ?? [],
  }
}

function walkableAt(grid: CollisionGrid, x: number, y: number): boolean {
  const { col, row } = pixelToTile(x, y)
  if (grid.cols === 0 || grid.rows === 0) return true
  // Missing/empty authored collision: treat out-of-range as blocked, zeros as walkable.
  return isWalkableTile(grid, col, row)
}

function clampToWalkable(
  grid: CollisionGrid,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): { x: number; y: number } {
  if (walkableAt(grid, toX, toY)) return { x: toX, y: toY }
  if (walkableAt(grid, toX, fromY)) return { x: toX, y: fromY }
  if (walkableAt(grid, fromX, toY)) return { x: fromX, y: toY }
  return { x: fromX, y: fromY }
}

function pickWanderTarget(
  state: NpcBehaviorState,
  collision: CollisionGrid,
  rng: () => number,
): TilePoint | null {
  const home = pixelToTile(state.homeX, state.homeY)
  const radius = Math.max(0, Math.floor(state.radiusTiles))
  const candidates: TilePoint[] = []
  for (let row = home.row - radius; row <= home.row + radius; row++) {
    for (let col = home.col - radius; col <= home.col + radius; col++) {
      const dx = col - home.col
      const dy = row - home.row
      if (dx * dx + dy * dy > radius * radius) continue
      if (!isWalkableTile(collision, col, row) && collision.cols > 0) continue
      candidates.push(tileCenter(col, row))
    }
  }
  if (!candidates.length) return null
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))
  return candidates[idx] ?? null
}

function patrolTarget(state: NpcBehaviorState): TilePoint | null {
  if (!state.path.length) return null
  const node = state.path[state.pathIndex % state.path.length]
  if (!node) return null
  return tileCenter(Math.round(node.x), Math.round(node.y))
}

function advanceToward(
  state: NpcBehaviorState,
  target: TilePoint,
  dtMs: number,
  collision: CollisionGrid,
  speed: number,
): NpcBehaviorState {
  const dx = target.x - state.x
  const dy = target.y - state.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1.5) {
    return {
      ...state,
      x: target.x,
      y: target.y,
      mode: "idle",
      targetX: null,
      targetY: null,
      pauseMs: NPC_WANDER_PAUSE_MS,
    }
  }
  const step = Math.min(dist, (speed * dtMs) / 1000)
  const nx = state.x + (dx / dist) * step
  const ny = state.y + (dy / dist) * step
  const clamped = clampToWalkable(collision, state.x, state.y, nx, ny)
  const moved = clamped.x !== state.x || clamped.y !== state.y
  return {
    ...state,
    x: clamped.x,
    y: clamped.y,
    facing: facingToward(state, target),
    mode: moved ? "walk" : "idle",
    targetX: target.x,
    targetY: target.y,
  }
}

/** Pure NPC locomotion: idle / wander / patrol, stop-and-face when the player is close. */
export function stepNpcBehavior(state: NpcBehaviorState, input: NpcBehaviorInput): NpcBehaviorState {
  const dtMs = input.dtMs > 0 && input.dtMs < 1 ? input.dtMs * 1000 : Math.max(0, input.dtMs)
  const rng = input.rng ?? Math.random
  const speed = input.speedPxPerSec ?? NPC_WALK_SPEED_PX
  const player = input.player

  if (player && Math.hypot(player.x - state.x, player.y - state.y) <= input.playerRangePx) {
    return {
      ...state,
      mode: "talk",
      facing: facingToward(state, player),
      targetX: null,
      targetY: null,
    }
  }

  if (state.behavior === "idle") {
    return { ...state, mode: "idle", targetX: null, targetY: null }
  }

  if (state.pauseMs > 0 && state.mode !== "walk") {
    const remaining = state.pauseMs - dtMs
    if (remaining > 0) return { ...state, mode: "idle", pauseMs: remaining }
    state = { ...state, pauseMs: 0 }
  }

  if (state.behavior === "wander") {
    let target =
      state.targetX != null && state.targetY != null ? { x: state.targetX, y: state.targetY } : null
    if (!target) {
      target = pickWanderTarget(state, input.collision, rng)
      if (!target) return { ...state, mode: "idle", pauseMs: NPC_WANDER_PAUSE_MS }
    }
    const next = advanceToward(state, target, dtMs, input.collision, speed)
    const home = pixelToTile(state.homeX, state.homeY)
    const here = pixelToTile(next.x, next.y)
    const distHome = Math.hypot(here.col - home.col, here.row - home.row)
    if (distHome > state.radiusTiles + 0.51) {
      return { ...next, x: state.homeX, y: state.homeY, mode: "idle", targetX: null, targetY: null }
    }
    return next
  }

  // patrol
  let next = state
  const target =
    next.targetX != null && next.targetY != null
      ? { x: next.targetX, y: next.targetY }
      : patrolTarget(next)
  if (!target) return { ...next, mode: "idle" }
  next = advanceToward(next, target, dtMs, input.collision, speed)
  if (next.mode === "idle" && next.targetX == null) {
    next = {
      ...next,
      pathIndex: next.path.length ? (next.pathIndex + 1) % next.path.length : 0,
    }
  }
  return next
}

export function tileDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y) / LOGICAL_TILE_PX
}
