"use client"

import { useEffect, useState } from "react"

function connection() {
  return (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection
}

// The browser handles viewport selection in <picture>, even before hydration.
// Save-Data can also request the lightweight layers on a wide screen.
export function useExploreLayerMobile() {
  const [saveData, setSaveData] = useState(false)

  useEffect(() => {
    const update = () => setSaveData(connection()?.saveData === true)
    update()
    const network = connection()
    network?.addEventListener?.("change", update)
    return () => network?.removeEventListener?.("change", update)
  }, [])

  return saveData
}
