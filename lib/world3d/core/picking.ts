import type { ActorSpec, Exit, Hotspot, InteractTarget, LevelDef, Vec3 } from "@/lib/world3d/types"
import { distanceXZ } from "@/lib/world3d/core/vec"

export interface PickHit {
  kind: "ground" | "hotspot" | "actor" | "exit"
  point: Vec3
  hotspot?: Hotspot
  actor?: ActorSpec
  exit?: Exit
}

export function interactTargetFromHit(hit: PickHit): InteractTarget | null {
  if (hit.kind === "hotspot" && hit.hotspot) return { type: "hotspot", hotspot: hit.hotspot }
  if (hit.kind === "actor" && hit.actor) return { type: "actor", actor: hit.actor }
  if (hit.kind === "exit" && hit.exit) return { type: "exit", exit: hit.exit }
  return null
}

export function approachPoint(target: InteractTarget, from: Vec3): Vec3 {
  const dest = targetPosition(target)
  const radius = targetRadius(target)
  const dx = from[0] - dest[0]
  const dz = from[2] - dest[2]
  const len = Math.hypot(dx, dz) || 1
  const stand = Math.max(0.55, radius * 0.72)
  return [dest[0] + (dx / len) * stand, dest[1], dest[2] + (dz / len) * stand]
}

export function targetPosition(target: InteractTarget): Vec3 {
  if (target.type === "hotspot") return target.hotspot.position
  if (target.type === "actor") return target.actor.position
  return target.exit.position
}

export function targetRadius(target: InteractTarget): number {
  if (target.type === "hotspot") return target.hotspot.radius
  if (target.type === "actor") return 1.15
  return target.exit.radius
}

export function targetKey(target: InteractTarget): string {
  if (target.type === "hotspot") return `hotspot:${target.hotspot.id}`
  if (target.type === "actor") return `actor:${target.actor.id}`
  return `exit:${target.exit.id}`
}

export function nearestActorByScreen(
  click: { x: number; y: number },
  projected: { actor: ActorSpec; point: { x: number; y: number } }[],
  radiusPx = 52,
): ActorSpec | null {
  let best: ActorSpec | null = null
  let bestDist = radiusPx
  for (const row of projected) {
    if (row.actor.kind === "player") continue
    const dist = Math.hypot(click.x - row.point.x, click.y - row.point.y)
    if (dist <= bestDist) {
      best = row.actor
      bestDist = dist
    }
  }
  return best
}

export function nearestInteractable(
  point: Vec3,
  level: LevelDef,
  actors: ActorSpec[],
): InteractTarget | null {
  let best: InteractTarget | null = null
  let bestDist = Infinity

  for (const actor of actors) {
    if (actor.kind === "player") continue
    const d = distanceXZ(point, actor.position)
    if (d <= 1.2 && d < bestDist) {
      best = { type: "actor", actor }
      bestDist = d
    }
  }
  for (const hotspot of level.hotspots) {
    const d = distanceXZ(point, hotspot.position)
    if (d <= hotspot.radius && d < bestDist) {
      best = { type: "hotspot", hotspot }
      bestDist = d
    }
  }
  for (const exit of level.exits) {
    const d = distanceXZ(point, exit.position)
    if (d <= exit.radius && d < bestDist) {
      best = { type: "exit", exit }
      bestDist = d
    }
  }
  return best
}

const ATMOSPHERE_NAMES = new Set(["sky", "water", "horizon-land", "stars"])

export function isAtmosphereObject(name: string | undefined): boolean {
  return Boolean(name && ATMOSPHERE_NAMES.has(name))
}

export function pickFromUserData(data: Record<string, unknown> | undefined, point: Vec3): PickHit {
  if (!data) return { kind: "ground", point }
  if (data.pick === "actor" && data.actor) {
    return { kind: "actor", point, actor: data.actor as ActorSpec }
  }
  if (data.pick === "hotspot" && data.hotspot) {
    return { kind: "hotspot", point, hotspot: data.hotspot as Hotspot }
  }
  if (data.pick === "exit" && data.exit) {
    return { kind: "exit", point, exit: data.exit as Exit }
  }
  return { kind: "ground", point }
}
