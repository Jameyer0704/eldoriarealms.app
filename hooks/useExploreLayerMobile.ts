"use client"

import { useSyncExternalStore } from "react"

function connection() {
  return (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection
}

function subscribe(onChange: () => void) {
  const network = connection()
  network?.addEventListener?.("change", onChange)
  return () => network?.removeEventListener?.("change", onChange)
}

// The browser handles viewport selection in <picture>, even before hydration.
// Save-Data can also request the lightweight layers on a wide screen.
export function useExploreLayerMobile() {
  return useSyncExternalStore(subscribe, () => connection()?.saveData === true, () => false)
}
