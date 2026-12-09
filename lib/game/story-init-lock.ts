/** System-event markers for story opening initialization (no custom event ids). */

export const STORY_INIT_LOCK_MESSAGE = "STORY_INIT_LOCK"
export const STORY_INIT_LEGACY_PREP_MESSAGE = "The Dungeon Master prepares your opening…"
export const STORY_INIT_LOCK_TTL_MS = 30_000

export function isStoryInitLockMessage(message: string): boolean {
  return message === STORY_INIT_LOCK_MESSAGE || message === STORY_INIT_LEGACY_PREP_MESSAGE
}

export function isStoryInitLockFresh(createdAt: Date, now = Date.now()): boolean {
  return now - createdAt.getTime() < STORY_INIT_LOCK_TTL_MS
}