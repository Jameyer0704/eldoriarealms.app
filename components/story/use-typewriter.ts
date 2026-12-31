"use client"

import { useEffect, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"

export function useTypewriter(text: string, enabled = true): string {
  const reduced = useReducedMotion()
  const instant = !enabled || reduced
  const [shown, setShown] = useState(instant ? text : "")

  useEffect(() => {
    if (instant) {
      setShown(text)
      return
    }
    setShown("")
    let index = 0
    const timer = window.setInterval(() => {
      index += 2
      setShown(text.slice(0, index))
      if (index >= text.length) window.clearInterval(timer)
    }, 24)
    return () => window.clearInterval(timer)
  }, [instant, text])

  return instant ? text : shown
}
