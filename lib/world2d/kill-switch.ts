export type World2dKillSwitchOptions = {
  /** `process.env.NEXT_PUBLIC_WORLD2D` when omitted (server/tests). */
  envFlag?: string | undefined
  /** Raw `world` query value, e.g. `classic` from `?world=classic`. */
  worldQuery?: string | null | undefined
}

/**
 * Whether the Phaser world viewport is allowed for this session.
 * - `NEXT_PUBLIC_WORLD2D` defaults **off** when unset (2D shell not release-ready).
 * - `?world=2d` opts a session in; `?world=classic` forces the legacy Explore board.
 */
export function isWorld2dEnabled(options?: World2dKillSwitchOptions): boolean {
  const world = options?.worldQuery ?? null
  if (world === "classic") return false
  if (world === "2d") return true

  const raw = options?.envFlag ?? process.env.NEXT_PUBLIC_WORLD2D
  if (raw === undefined || raw.trim() === "") return false
  const flag = raw.trim().toLowerCase()
  return flag === "1" || flag === "true" || flag === "on" || flag === "yes"
}