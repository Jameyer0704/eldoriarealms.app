import "server-only"

import { AsyncLocalStorage } from "node:async_hooks"
export type PlayUserBootstrap = {
  attestedGuestUserId?: string
}

const playUserBootstrap = new AsyncLocalStorage<PlayUserBootstrap>()

export function runWithPlayUserBootstrap<T>(options: PlayUserBootstrap | undefined, fn: () => T): T {
  if (!options?.attestedGuestUserId) return fn()
  return playUserBootstrap.run(options, fn)
}

export function readPlayUserBootstrap(): PlayUserBootstrap | undefined {
  return playUserBootstrap.getStore()
}