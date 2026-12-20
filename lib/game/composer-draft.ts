export const COMPOSER_DRAFT_PREFIX = "eldoria:composer-draft:"
export const COMPOSER_DRAFT_INDEX_KEY = "eldoria:composer-draft-index"
export const COMPOSER_DRAFT_MAX_CHARS = 2000
export const COMPOSER_DRAFT_MAX_ENTRIES = 12
export const COMPOSER_DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
export const COMPOSER_DRAFT_DEBOUNCE_MS = 400

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const GAME_ERRORS = new Set([
  "CHARACTER_DEATH",
  "AI_QUOTA_EXCEEDED",
  "PARTY_MUTED",
  "PARTY_AGE_REQUIRED",
  "AI_SPEND_BREAKER_FREE",
  "AI_SPEND_BREAKER_GLOBAL",
  "NOT_YOUR_TURN",
  "RATE_LIMITED",
  "AI_NOT_CONFIGURED",
  "NO_PENDING_ROLL",
  "ROLL_ALREADY_RESOLVED",
  "GUEST_TURN_LIMIT",
])

export function isTransportTurnFailure(message: string): boolean {
  const code = message.trim()
  if (!code) return true
  return !GAME_ERRORS.has(code)
}

interface DraftIndexEntry {
  sessionId: string
  updatedAt: number
}

function readIndex(storage: Storage): DraftIndexEntry[] {
  try {
    const raw = storage.getItem(COMPOSER_DRAFT_INDEX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((row): row is DraftIndexEntry => {
      if (!row || typeof row !== "object") return false
      const entry = row as DraftIndexEntry
      return typeof entry.sessionId === "string" && typeof entry.updatedAt === "number"
    })
  } catch {
    return []
  }
}

function writeIndex(storage: Storage, entries: DraftIndexEntry[]) {
  if (entries.length === 0) {
    storage.removeItem(COMPOSER_DRAFT_INDEX_KEY)
    return
  }
  storage.setItem(COMPOSER_DRAFT_INDEX_KEY, JSON.stringify(entries))
}

function prune(storage: Storage, keepSessionId: string | null): DraftIndexEntry[] {
  const now = Date.now()
  let entries = readIndex(storage).filter((entry) => {
    if (!SESSION_ID.test(entry.sessionId)) return false
    if (now - entry.updatedAt > COMPOSER_DRAFT_MAX_AGE_MS && entry.sessionId !== keepSessionId) return false
    return true
  })
  entries.sort((a, b) => b.updatedAt - a.updatedAt)
  const dropped = entries.slice(COMPOSER_DRAFT_MAX_ENTRIES)
  entries = entries.slice(0, COMPOSER_DRAFT_MAX_ENTRIES)
  for (const entry of dropped) {
    if (entry.sessionId === keepSessionId) continue
    storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${entry.sessionId}`)
  }
  const live = new Set(entries.map((entry) => entry.sessionId))
  for (const old of readIndex(storage)) {
    if (!live.has(old.sessionId) && old.sessionId !== keepSessionId) {
      storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${old.sessionId}`)
    }
  }
  return entries
}

function isQuota(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const row = error as { name?: string; code?: number }
  return row.name === "QuotaExceededError" || row.code === 22
}

export function loadComposerDraft(storage: Storage | null | undefined, sessionId: string): string | null {
  if (!storage || !SESSION_ID.test(sessionId)) return null
  try {
    prune(storage, sessionId)
    const raw = storage.getItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`)
    if (!raw) return null
    const text = raw.trim().slice(0, COMPOSER_DRAFT_MAX_CHARS)
    return text ? text : null
  } catch {
    return null
  }
}

export function clearComposerDraft(storage: Storage | null | undefined, sessionId: string): void {
  if (!storage || !SESSION_ID.test(sessionId)) return
  try {
    storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`)
    const next = readIndex(storage).filter((entry) => entry.sessionId !== sessionId)
    writeIndex(storage, next)
  } catch {
    /* ignore */
  }
}

export function saveComposerDraft(storage: Storage | null | undefined, sessionId: string, text: string): void {
  if (!storage || !SESSION_ID.test(sessionId)) return
  const trimmed = text.trim().slice(0, COMPOSER_DRAFT_MAX_CHARS)
  if (!trimmed) {
    clearComposerDraft(storage, sessionId)
    return
  }
  const write = () => {
    const entries = prune(storage, sessionId).filter((entry) => entry.sessionId !== sessionId)
    entries.unshift({ sessionId, updatedAt: Date.now() })
    storage.setItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`, trimmed)
    writeIndex(storage, entries.slice(0, COMPOSER_DRAFT_MAX_ENTRIES))
  }
  try {
    write()
  } catch (error) {
    if (!isQuota(error)) return
    try {
      for (const entry of readIndex(storage)) {
        if (entry.sessionId !== sessionId) {
          storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${entry.sessionId}`)
        }
      }
      write()
    } catch {
      /* ignore */
    }
  }
}