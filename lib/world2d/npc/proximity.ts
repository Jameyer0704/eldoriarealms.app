export type ProximityActor = {
  id: string
  x: number
  y: number
}

export type NearestHit<T extends ProximityActor> = {
  actor: T
  distancePx: number
}

/** Closest actor within rangePx of the player, or null. */
export function nearestInRange<T extends ProximityActor>(
  actors: readonly T[],
  player: { x: number; y: number },
  rangePx: number,
): NearestHit<T> | null {
  let best: NearestHit<T> | null = null
  for (const actor of actors) {
    const distancePx = Math.hypot(actor.x - player.x, actor.y - player.y)
    if (distancePx > rangePx) continue
    if (!best || distancePx < best.distancePx) best = { actor, distancePx }
  }
  return best
}

export function withinRange(
  a: { x: number; y: number },
  b: { x: number; y: number },
  rangePx: number,
): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) <= rangePx
}
