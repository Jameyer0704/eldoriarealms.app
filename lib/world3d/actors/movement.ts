import type { Vec3 } from "@/lib/world3d/types"
import {
  copyVec3,
  distance2,
  lerpAngle,
  resolvePath,
  yawToward,
  type Pathfinder,
} from "@/lib/world3d/actors/pathfinder"

export interface MovementOptions {
  walkSpeed?: number
  runSpeed?: number
  arriveRadius?: number
  runDistance?: number
  turnRate?: number
}

export interface MovementSnapshot {
  position: Vec3
  facing: number
  moving: boolean
  running: boolean
  remaining: number
  waypointIndex: number
  path: Vec3[]
}

const DEFAULTS = {
  walkSpeed: 1.7,
  runSpeed: 3.6,
  arriveRadius: 0.12,
  runDistance: 6,
  turnRate: 10,
}

export class MovementController {
  private pathfinder: Pathfinder | null
  private position: Vec3
  private facing: number
  private path: Vec3[] = []
  private waypointIndex = 0
  private moving = false
  private running = false
  private readonly walkSpeed: number
  private readonly runSpeed: number
  private readonly arriveRadius: number
  private readonly runDistance: number
  private readonly turnRate: number

  constructor(
    start: Vec3,
    facing = 0,
    pathfinder: Pathfinder | null = null,
    options: MovementOptions = {},
  ) {
    this.position = copyVec3(start)
    this.facing = facing
    this.pathfinder = pathfinder
    this.walkSpeed = options.walkSpeed ?? DEFAULTS.walkSpeed
    this.runSpeed = options.runSpeed ?? DEFAULTS.runSpeed
    this.arriveRadius = options.arriveRadius ?? DEFAULTS.arriveRadius
    this.runDistance = options.runDistance ?? DEFAULTS.runDistance
    this.turnRate = options.turnRate ?? DEFAULTS.turnRate
  }

  setPathfinder(pathfinder: Pathfinder | null) {
    this.pathfinder = pathfinder
  }

  teleport(position: Vec3, facing?: number) {
    this.position = copyVec3(position)
    if (facing !== undefined) this.facing = facing
    this.stop()
  }

  stop() {
    this.path = []
    this.waypointIndex = 0
    this.moving = false
    this.running = false
  }

  moveTo(target: Vec3): Vec3[] {
    const path = resolvePath(this.pathfinder, this.position, target)
    this.path = path.map(copyVec3)
    this.waypointIndex = 0
    this.moving = this.path.length > 0
    this.running = this.remainingDistance() >= this.runDistance
    return this.path.map(copyVec3)
  }

  snapshot(): MovementSnapshot {
    return {
      position: copyVec3(this.position),
      facing: this.facing,
      moving: this.moving,
      running: this.running,
      remaining: this.remainingDistance(),
      waypointIndex: this.waypointIndex,
      path: this.path.map(copyVec3),
    }
  }

  tick(dt: number): MovementSnapshot {
    if (!this.moving || this.path.length === 0) {
      this.moving = false
      this.running = false
      return this.snapshot()
    }

    let remainingStep = (this.running ? this.runSpeed : this.walkSpeed) * Math.max(0, dt)

    while (remainingStep > 0 && this.waypointIndex < this.path.length) {
      const target = this.path[this.waypointIndex]
      const dist = distance2(this.position, target)
      if (dist <= this.arriveRadius) {
        this.position = [target[0], target[1], target[2]]
        this.waypointIndex += 1
        continue
      }

      const desiredYaw = yawToward(this.position, target)
      this.facing = lerpAngle(this.facing, desiredYaw, Math.min(1, this.turnRate * dt))

      const step = Math.min(remainingStep, dist)
      const t = step / dist
      this.position = [
        this.position[0] + (target[0] - this.position[0]) * t,
        this.position[1] + (target[1] - this.position[1]) * t,
        this.position[2] + (target[2] - this.position[2]) * t,
      ]
      remainingStep -= step
    }

    if (this.waypointIndex >= this.path.length) {
      this.moving = false
      this.running = false
    } else {
      this.running = this.remainingDistance() >= this.runDistance
    }

    return this.snapshot()
  }

  private remainingDistance(): number {
    if (!this.moving || this.waypointIndex >= this.path.length) return 0
    let total = distance2(this.position, this.path[this.waypointIndex])
    for (let i = this.waypointIndex; i < this.path.length - 1; i += 1) {
      total += distance2(this.path[i], this.path[i + 1])
    }
    return total
  }
}
