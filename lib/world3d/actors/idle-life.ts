import type { ActorKind, AnimState, Vec3 } from "@/lib/world3d/types"
import { distance2, yawToward } from "@/lib/world3d/actors/pathfinder"

export interface IdleLifeOptions {
  lookRadius?: number
  idleCycleSeconds?: number
  talkGestureSeconds?: number
}

export interface IdleLifeSnapshot {
  lookYaw: number | null
  lookingAtPlayer: boolean
  requestIdleCycle: boolean
  requestTalkGesture: boolean
}

const DEFAULTS = {
  lookRadius: 4.2,
  idleCycleSeconds: 7.5,
  talkGestureSeconds: 2.8,
}

/**
 * NPC ambient behaviour: idle clip variety, look at a nearby player, talk gestures.
 */
export class IdleLifeController {
  private readonly kind: ActorKind
  private readonly lookRadius: number
  private readonly idleCycleSeconds: number
  private readonly talkGestureSeconds: number
  private idleTimer = 0
  private talkTimer = 0
  private seed: number

  constructor(kind: ActorKind, seed = 1, options: IdleLifeOptions = {}) {
    this.kind = kind
    this.lookRadius = options.lookRadius ?? DEFAULTS.lookRadius
    this.idleCycleSeconds = options.idleCycleSeconds ?? DEFAULTS.idleCycleSeconds
    this.talkGestureSeconds = options.talkGestureSeconds ?? DEFAULTS.talkGestureSeconds
    this.seed = seed
    this.idleTimer = (seed % 5) * 0.7
  }

  tick(
    dt: number,
    anim: AnimState,
    position: Vec3,
    playerPosition: Vec3 | null | undefined,
    moving: boolean,
  ): IdleLifeSnapshot {
    const snapshot: IdleLifeSnapshot = {
      lookYaw: null,
      lookingAtPlayer: false,
      requestIdleCycle: false,
      requestTalkGesture: false,
    }

    if (this.kind === "enemy" && anim !== "talk" && anim !== "idle") {
      return snapshot
    }

    if (playerPosition && !moving && (anim === "idle" || anim === "talk")) {
      const dist = distance2(position, playerPosition)
      if (dist <= this.lookRadius && dist > 0.05) {
        snapshot.lookingAtPlayer = true
        snapshot.lookYaw = yawToward(position, playerPosition)
      }
    }

    if (this.kind === "player") return snapshot

    if (anim === "idle" && !moving) {
      this.idleTimer += dt
      const interval = this.idleCycleSeconds + (this.seed % 3)
      if (this.idleTimer >= interval) {
        this.idleTimer = 0
        snapshot.requestIdleCycle = true
      }
    } else {
      this.idleTimer = 0
    }

    if (anim === "talk") {
      this.talkTimer += dt
      if (this.talkTimer >= this.talkGestureSeconds) {
        this.talkTimer = 0
        snapshot.requestTalkGesture = true
      }
    } else {
      this.talkTimer = 0
    }

    return snapshot
  }
}

export function hashActorId(id: string): number {
  let hash = 2166136261
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}
