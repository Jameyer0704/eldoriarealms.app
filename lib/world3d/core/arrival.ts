import type { InteractTarget, Vec3 } from "@/lib/world3d/types"
import { targetKey, targetPosition, targetRadius } from "@/lib/world3d/core/picking"
import { distanceXZ } from "@/lib/world3d/core/vec"

export interface ArrivalState {
  pending: InteractTarget | null
  firedKey: string | null
}

export const EMPTY_ARRIVAL: ArrivalState = { pending: null, firedKey: null }

export function beginApproach(target: InteractTarget): ArrivalState {
  return { pending: target, firedKey: null }
}

export function clearApproach(): ArrivalState {
  return { pending: null, firedKey: null }
}

export function hasArrived(player: Vec3, target: InteractTarget, slack = 0.45): boolean {
  return distanceXZ(player, targetPosition(target)) <= targetRadius(target) + slack
}

export interface ArrivalResult {
  state: ArrivalState
  interact: InteractTarget | null
  exit: InteractTarget | null
}

/** Fire onInteract / onExit only after the player is inside the target radius. */
export function resolveArrival(
  state: ArrivalState,
  player: Vec3,
  pathDone = false,
): ArrivalResult {
  if (!state.pending) return { state, interact: null, exit: null }
  const key = targetKey(state.pending)
  if (state.firedKey === key) return { state, interact: null, exit: null }
  const reached = hasArrived(player, state.pending)
  // NPCs can stand just off the navmesh. Once the walk ends, talk from the closest reachable tile.
  const closeEnough =
    reached ||
    (pathDone &&
      state.pending.type !== "exit" &&
      distanceXZ(player, targetPosition(state.pending)) <= targetRadius(state.pending) + 4.2)
  if (!closeEnough) return { state, interact: null, exit: null }

  const next: ArrivalState = { pending: null, firedKey: key }
  if (state.pending.type === "exit") {
    return { state: next, interact: null, exit: state.pending }
  }
  return { state: next, interact: state.pending, exit: null }
}
