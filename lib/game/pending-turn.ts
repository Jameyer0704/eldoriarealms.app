export const PENDING_TURN_PREFIX = "eldoria:pending-turn:"
export const PENDING_TURN_MAX_CHARS = 2000

export type PendingTurnState = {
  actionId: string
  text: string
  uncertain: boolean
}

const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/
const ACTION_ID = /^[A-Za-z0-9:_-]{1,80}$/

function storageKey(sessionId: string): string | null {
  const id = sessionId.trim()
  if (!SESSION_ID.test(id)) return null
  return `${PENDING_TURN_PREFIX}${id}`
}

function parsePendingTurn(raw: string | null): PendingTurnState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return null
    const row = parsed as { actionId?: unknown; text?: unknown; uncertain?: unknown }
    if (typeof row.actionId !== "string" || !ACTION_ID.test(row.actionId)) return null
    if (typeof row.text !== "string") return null
    const text = row.text.trim().slice(0, PENDING_TURN_MAX_CHARS)
    if (!text) return null
    return {
      actionId: row.actionId,
      text,
      uncertain: row.uncertain === true,
    }
  } catch {
    return null
  }
}

export function loadPendingTurn(
  storage: Storage | null | undefined,
  sessionId: string,
): PendingTurnState | null {
  const key = storageKey(sessionId)
  if (!storage || !key) return null
  try {
    return parsePendingTurn(storage.getItem(key))
  } catch {
    return null
  }
}

export function clearPendingTurn(storage: Storage | null | undefined, sessionId: string): void {
  const key = storageKey(sessionId)
  if (!storage || !key) return
  try {
    storage.removeItem(key)
  } catch {
    /* ignore */
  }
}

export function savePendingTurn(
  storage: Storage | null | undefined,
  sessionId: string,
  state: PendingTurnState,
): void {
  const key = storageKey(sessionId)
  if (!storage || !key) return
  const text = state.text.trim().slice(0, PENDING_TURN_MAX_CHARS)
  if (!text || !ACTION_ID.test(state.actionId)) {
    clearPendingTurn(storage, sessionId)
    return
  }
  try {
    storage.setItem(
      key,
      JSON.stringify({
        actionId: state.actionId,
        text,
        uncertain: state.uncertain === true,
      } satisfies PendingTurnState),
    )
  } catch {
    /* ignore */
  }
}

export function newClientActionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
