"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}
const ready = () => true
const starting = () => false

/** Keep the server and first client render identical until event handlers attach. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, ready, starting)
}
