import type { CombatEncounter } from "@/lib/game/combat/types"
import { cellToWorld } from "@/lib/world3d/combat3d/grid"
import type {
  CombatCameraCue,
  CombatCameraShot,
  CombatGridDef,
  GridCell,
} from "@/lib/world3d/combat3d/types"
import type { Vec3 } from "@/lib/world3d/types"

function midpoint(points: Vec3[]): Vec3 {
  if (!points.length) return [0, 0, 0]
  const sum = points.reduce(
    (acc, point) => [acc[0] + point[0], acc[1] + point[1], acc[2] + point[2]] as Vec3,
    [0, 0, 0] as Vec3,
  )
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length]
}

export function desiredCombatCamera(input: {
  shot: CombatCameraShot
  grid: CombatGridDef
  cells: Record<string, GridCell>
  encounter: CombatEncounter
  actorId?: string | null
  targetId?: string | null
}): CombatCameraCue {
  const living = input.encounter.fighters.filter((fighter) => fighter.hp > 0 || fighter.team === "player")
  const points = living
    .map((fighter) => input.cells[fighter.id])
    .filter((cell): cell is GridCell => Boolean(cell))
    .map((cell) => cellToWorld(input.grid, cell, 0.9))

  const actorCell = input.actorId ? input.cells[input.actorId] : undefined
  const targetCell = input.targetId ? input.cells[input.targetId] : undefined
  const actorPos = actorCell ? cellToWorld(input.grid, actorCell, 1) : undefined
  const targetPos = targetCell ? cellToWorld(input.grid, targetCell, 1) : undefined

  switch (input.shot) {
    case "establish":
      return {
        shot: "establish",
        lookAt: midpoint(points),
        followIds: living.map((fighter) => fighter.id),
        distance: 10.4,
        height: 8.2,
      }
    case "active-unit":
      return {
        shot: "active-unit",
        lookAt: actorPos ?? midpoint(points),
        followIds: input.actorId ? [input.actorId] : living.map((fighter) => fighter.id),
        distance: 10.6,
        height: 8.4,
      }
    case "move":
      return {
        shot: "move",
        lookAt: actorPos ?? midpoint(points),
        followIds: input.actorId ? [input.actorId] : [],
        distance: 13,
        height: 9.6,
      }
    case "attack":
    case "cast":
    case "impact":
    case "enemy-intent": {
      const focus = [actorPos, targetPos].filter((point): point is Vec3 => Boolean(point))
      return {
        shot: input.shot,
        lookAt: focus.length ? midpoint(focus) : midpoint(points),
        followIds: [input.actorId, input.targetId].filter((id): id is string => Boolean(id)),
        distance: input.shot === "cast" ? 13.5 : 12,
        height: 8.8,
      }
    }
    case "victory":
      return {
        shot: "victory",
        lookAt: actorPos ?? midpoint(points),
        followIds: input.encounter.fighters.filter((fighter) => fighter.team === "player").map((fighter) => fighter.id),
        distance: 13,
        height: 9,
      }
    case "defeat":
      return {
        shot: "defeat",
        lookAt: actorPos ?? midpoint(points),
        followIds: input.encounter.fighters.filter((fighter) => fighter.team === "player").map((fighter) => fighter.id),
        distance: 10,
        height: 6.5,
      }
    default:
      return {
        shot: "establish",
        lookAt: midpoint(points),
        followIds: living.map((fighter) => fighter.id),
        distance: 16,
        height: 12,
      }
  }
}
