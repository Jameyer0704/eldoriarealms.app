export const FAILED_TURN_PREFIX = "eldoria:failed-turn:"
export const FAILED_TURN_MAX_CHARS = 2000

export type FailedTurnState = {
  text: string
  uncertain: boolean
  narrationCount?: number
}

const SESSION_ID = /^[a-z0-9][a-z0-9:_-]{0,80}$/i

function storageKey(sessionId: string): string | null {
  const id = sessionId.trim()
  if (!SESSION_ID.test(id)) return null
  return `${FAILED_TURN_PREFIX}${id}`
}

function parseFailedTurn(raw: string | null): FailedTurnState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return null
    const row = parsed as { text?: unknown; uncertain?: unknown; narrationCount?: unknown }
    if (typeof row.text !== "string") return null
    const text = row.text.trim().slice(0, FAILED_TURN_MAX_CHARS)
    if (!text) return null
    const state: FailedTurnState = {
      text,
      uncertain: row.uncertain === true,
    }
    if (typeof row.narrationCount === "number" && Number.isFinite(row.narrationCount)) {
      state.narrationCount = row.narrationCount
    }
    return state
  } catch {
    return null
  }
}

export function loadFailedTurn(
  storage: Storage | null | undefined,
  sessionId: string,
): FailedTurnState | null {
  const key = storageKey(sessionId)
  if (!storage || !key) return null
  try {
    return parseFailedTurn(storage.getItem(key))
  } catch {
    return null
  }
}

export function clearFailedTurn(storage: Storage | null | undefined, sessionId: string): void {
  const key = storageKey(sessionId)
  if (!storage || !key) return
  try {
    storage.removeItem(key)
  } catch {
    /* ignore */
  }
}

export function saveFailedTurn(
  storage: Storage | null | undefined,
  sessionId: string,
  state: FailedTurnState,
): void {
  const key = storageKey(sessionId)
  if (!storage || !key) return
  const text = state.text.trim().slice(0, FAILED_TURN_MAX_CHARS)
  if (!text) {
    clearFailedTurn(storage, sessionId)
    return
  }
  const payload: FailedTurnState = {
    text,
    uncertain: state.uncertain === true,
  }
  if (typeof state.narrationCount === "number" && Number.isFinite(state.narrationCount)) {
    payload.narrationCount = state.narrationCount
  }
  try {
    storage.setItem(key, JSON.stringify(payload))
  } catch {
    /* ignore */
  }
}
