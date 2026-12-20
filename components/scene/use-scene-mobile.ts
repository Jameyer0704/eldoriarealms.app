"use client"

import { useEffect, useState } from "react"

const MOBILE_QUERY = "(max-width: 639px)"

export function useSceneMobile(preferMobilePlate = true) {
  const [mobile, setMobile] = useState(false)

  useEffect(() => {
    if (!preferMobilePlate) {
      setMobile(false)
      return
    }
    const mq = window.matchMedia(MOBILE_QUERY)
    const update = () => setMobile(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [preferMobilePlate])

  return preferMobilePlate ? mobile : false
}