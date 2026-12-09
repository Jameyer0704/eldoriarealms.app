"use client"

import { useEffect, useState } from "react"

/** Gradually reveals streaming narration for a subtle “alive” feel. */
export function useTypingReveal(fullText: string | null | undefined, active: boolean, charsPerTick = 4) {
  const [visible, setVisible] = useState("")

  useEffect(() => {
    if (!fullText) {
      setVisible("")
      return
    }
    if (!active) {
      setVisible(fullText)
      return
    }

    setVisible("")
    let index = 0
    const id = window.setInterval(() => {
      index += charsPerTick
      setVisible(fullText.slice(0, index))
      if (index >= fullText.length) window.clearInterval(id)
    }, 20)
    return () => window.clearInterval(id)
  }, [fullText, active, charsPerTick])

  return visible || fullText || ""
}