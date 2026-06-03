// Client-side session storage for game state
const STORAGE_KEY = "eldoria_session"

interface StoredSession {
  sessionId: string
  playerId: string
  playerToken: string
  characterName?: string
}

export function storeSession(data: StoredSession): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage errors
  }
}

export function getStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

export function updateStoredCharacter(sessionId: string, characterName: string): void {
  if (typeof window === "undefined") return
  try {
    const stored = getStoredSession()
    if (stored && stored.sessionId === sessionId) {
      storeSession({ ...stored, characterName })
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
