import { tideView, type TideSave } from "./tideglass"
import { parseOutingAction } from "./harbor-outing"

// Only an unresolved choice ID and its step survive a reload in this tab.
// The server remains the only source of moves, rewards and dice.
export function rememberChoice(session: string | undefined, step: number, action?: string) {
  if (!session) return
  try {
    const key = "eldoria:choice:" + session
    if (action) sessionStorage.setItem(key, JSON.stringify({ step, action }))
    else sessionStorage.removeItem(key)
  } catch {
    // Private browsing may disable storage. The normal save still works.
  }
}

export function pendingChoice(session: string, initial: TideSave): string | undefined {
  try {
    const marker = JSON.parse(sessionStorage.getItem("eldoria:choice:" + session) ?? "null")
    if (!marker) return
    if (
      marker.step === initial.moves.length &&
      (tideView(initial).choices.some((c) => c.id === marker.action) ||
        (typeof marker.action === "string" &&
          parseOutingAction(marker.action)?.revision === (initial.outing?.revision ?? 0)))
    )
      return marker.action
    rememberChoice(session, 0)
  } catch {
    // Missing or unreadable markers never trigger a write to the game.
  }
}

export async function checkChoice(
  initial: TideSave,
  read: () => Promise<TideSave | undefined>,
  signal: AbortSignal,
) {
  for (const delay of [0, 300, 900, 1800]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
    if (signal.aborted) return
    const current = await read()
    if (signal.aborted || !current) return
    if (current.moves.length > initial.moves.length ||
      (current.outing?.revision ?? 0) > (initial.outing?.revision ?? 0)) return current
  }
}
