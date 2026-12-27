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

export type World2dPersistClient = {
  save: (pos: World2dPersistedPosition) => Promise<void>
  lastAcceptedSeq: () => number
}

/**
 * Serializes position writes and drops stale responses so an older in-flight
 * save cannot land after a newer stop / region-change write.
 */
export function createWorld2dPersistClient(options: {
  persist: (pos: World2dPersistedPosition) => Promise<unknown>
}): World2dPersistClient {
  let seq = 0
  let accepted = 0
  let inFlight = false
  let queued: World2dPersistedPosition | null = null

  const run = async (pos: World2dPersistedPosition): Promise<void> => {
    const mySeq = ++seq
    inFlight = true
    try {
      await options.persist(pos)
      if (mySeq >= accepted) accepted = mySeq
    } catch {
      // Keep walking even if a save fails.
    } finally {
      inFlight = false
      const next = queued
      queued = null
      if (next) await run(next)
    }
  }

  return {
    async save(pos) {
      if (inFlight) {
        queued = pos
        return
      }
      await run(pos)
    },
    lastAcceptedSeq: () => accepted,
  }
}
