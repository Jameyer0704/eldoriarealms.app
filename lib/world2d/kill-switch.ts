export type World2dKillSwitchOptions = {
  /** `process.env.NEXT_PUBLIC_WORLD2D` when omitted (server/tests). */
  envFlag?: string | undefined
  /** Raw `world` query value, e.g. `classic` from `?world=classic`. */
  worldQuery?: string | null | undefined
}

/**
 * Whether the Phaser world viewport is allowed for this session.
 * - `NEXT_PUBLIC_WORLD2D` defaults **on** when unset.
 * - `?world=classic` forces the legacy Explore board.
 */
export function isWorld2dEnabled(options?: World2dKillSwitchOptions): boolean {
  const world = options?.worldQuery ?? null
  if (world === "classic") return false

  const raw = options?.envFlag ?? process.env.NEXT_PUBLIC_WORLD2D
  if (raw === undefined || raw.trim() === "") return true
  const flag = raw.trim().toLowerCase()
  if (flag === "0" || flag === "false" || flag === "off" || flag === "no") return false
  return true
}