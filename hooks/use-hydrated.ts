"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}
const ready = () => true
const starting = () => false

/** A resumed board can paint before controls have their event handlers. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, ready, starting)
}
