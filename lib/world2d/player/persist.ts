import type { World2dPersistedPosition } from "@/lib/world2d/types"

export const WORLD2D_PERSIST_MAX_INTERVAL_MS = 5000
export const WORLD2D_NEAR_HOTSPOT_EVENT = "eldoria-world2d-near-hotspot"

export type World2dPersistSave = (pos: World2dPersistedPosition) => void

export type World2dPersistScheduler = {
  note: (pos: World2dPersistedPosition, moving: boolean) => void
  saveNow: (pos: World2dPersistedPosition) => void
  flush: () => void
  lastSaved: () => World2dPersistedPosition | null
  saveCount: () => number
}

function persistKey(pos: World2dPersistedPosition): string {
  return `${pos.regionId}:${pos.tileX}:${pos.tileY}:${pos.facing ?? ""}`
}

/**
 * Position saves stay off the Phaser frame loop.
 * Flush on stop, on demand (warp / interact / hide), or at most every 5s while walking.
 */
export function createWorld2dPersistScheduler(options: {
  save: World2dPersistSave
  now?: () => number
  maxIntervalMs?: number
}): World2dPersistScheduler {
  const now = options.now ?? (() => Date.now())
  const maxIntervalMs = options.maxIntervalMs ?? WORLD2D_PERSIST_MAX_INTERVAL_MS
  let pending: World2dPersistedPosition | null = null
  let lastSaved: World2dPersistedPosition | null = null
  let lastSavedKey = ""
  let lastSaveAt = now()
  let wasMoving = false
  let saves = 0

  const flush = () => {
    if (!pending) return
    const key = persistKey(pending)
    if (key === lastSavedKey) {
      pending = null
      return
    }
    lastSaved = pending
    lastSavedKey = key
    lastSaveAt = now()
    saves += 1
    options.save(pending)
    pending = null
  }

  return {
    note(pos, moving) {
      pending = pos
      const elapsed = now() - lastSaveAt
      if (wasMoving && !moving) flush()
      else if (moving && elapsed >= maxIntervalMs) flush()
      wasMoving = moving
    },
    saveNow(pos) {
      pending = pos
      wasMoving = false
      flush()
    },
    flush,
    lastSaved: () => lastSaved,
    saveCount: () => saves,
  }
}
