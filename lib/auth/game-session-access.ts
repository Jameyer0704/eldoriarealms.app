export const GAME_SESSION_ACCESS_DENIED = "You don't have access to this game session"

export function isGameSessionAccessDenied(err: unknown): boolean {
  return err instanceof Error && err.message === GAME_SESSION_ACCESS_DENIED
}
