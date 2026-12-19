"use client"

import { useEffect, useState } from "react"

/** Lyra batch-10: serve 768×432 layer variants below 768px or when Save-Data is on. */
export function useExploreLayerMobile(): boolean {
  const [mobile, setMobile] = useState(false)

  useEffect(() => {
    const update = () => {
      const narrow = window.matchMedia("(max-width: 767px)").matches
      const saveData =
        typeof navigator !== "undefined" &&
        "connection" in navigator &&
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
      setMobile(narrow || Boolean(saveData))
    }
    update()
    const mq = window.matchMedia("(max-width: 767px)")
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  return mobile
}