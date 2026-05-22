/**
 * Session storage utilities for game persistence across refreshes
 * Stores tokens in both localStorage (persistent) and sessionStorage (tab-specific)
 */

const STORAGE_PREFIX = "dnd_game_"

export interface StoredSession {
  sessionId: string
  playerToken: string
  playerId: string
  characterName?: string
  timestamp: number
}

/**
 * Store session data for recovery on refresh
 */
export function storeSession(data: Omit<StoredSession, "timestamp">): void {
  if (typeof window === "undefined") return

  const session: StoredSession = {
    ...data,
    timestamp: Date.now(),
  }

  const key = `${STORAGE_PREFIX}${data.sessionId}`
  
  try {
    // Store in both for redundancy
    localStorage.setItem(key, JSON.stringify(session))
    sessionStorage.setItem(key, JSON.stringify(session))
    
    // Also store the current session ID for quick lookup
    localStorage.setItem(`${STORAGE_PREFIX}current`, data.sessionId)
    sessionStorage.setItem(`${STORAGE_PREFIX}current`, data.sessionId)
  } catch (error) {
    console.error("[v0] Failed to store session:", error)
  }
}

/**
 * Retrieve stored session for a specific game
 */
export function getStoredSession(sessionId: string): StoredSession | null {
  if (typeof window === "undefined") return null

  const key = `${STORAGE_PREFIX}${sessionId}`

  try {
    // Try sessionStorage first (more recent), then localStorage
    const sessionData = sessionStorage.getItem(key) || localStorage.getItem(key)
    
    if (!sessionData) return null

    const session: StoredSession = JSON.parse(sessionData)
    
    // Check if session is older than 24 hours
    const maxAge = 24 * 60 * 60 * 1000
    if (Date.now() - session.timestamp > maxAge) {
      clearSession(sessionId)
      return null
    }

    return session
  } catch (error) {
    console.error("[v0] Failed to retrieve session:", error)
    return null
  }
}

/**
 * Get the current active session ID
 */
export function getCurrentSessionId(): string | null {
  if (typeof window === "undefined") return null

  try {
    return sessionStorage.getItem(`${STORAGE_PREFIX}current`) || 
           localStorage.getItem(`${STORAGE_PREFIX}current`)
  } catch {
    return null
  }
}

/**
 * Clear stored session data
 */
export function clearSession(sessionId: string): void {
  if (typeof window === "undefined") return

  const key = `${STORAGE_PREFIX}${sessionId}`

  try {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
    
    // Clear current if it matches
    if (localStorage.getItem(`${STORAGE_PREFIX}current`) === sessionId) {
      localStorage.removeItem(`${STORAGE_PREFIX}current`)
    }
    if (sessionStorage.getItem(`${STORAGE_PREFIX}current`) === sessionId) {
      sessionStorage.removeItem(`${STORAGE_PREFIX}current`)
    }
  } catch (error) {
    console.error("[v0] Failed to clear session:", error)
  }
}

/**
 * Update stored session with new character data
 */
export function updateStoredCharacter(sessionId: string, characterName: string): void {
  const session = getStoredSession(sessionId)
  if (session) {
    storeSession({
      ...session,
      characterName,
    })
  }
}

/**
 * Get all stored sessions (for showing "Resume Game" options)
 */
export function getAllStoredSessions(): StoredSession[] {
  if (typeof window === "undefined") return []

  const sessions: StoredSession[] = []
  const maxAge = 24 * 60 * 60 * 1000

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(STORAGE_PREFIX) && !key.endsWith("current")) {
        const data = localStorage.getItem(key)
        if (data) {
          const session: StoredSession = JSON.parse(data)
          if (Date.now() - session.timestamp <= maxAge) {
            sessions.push(session)
          }
        }
      }
    }
  } catch (error) {
    console.error("[v0] Failed to get all sessions:", error)
  }

  return sessions.sort((a, b) => b.timestamp - a.timestamp)
}
