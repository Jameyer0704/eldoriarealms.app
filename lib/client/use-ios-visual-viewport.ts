"use client"

import { useEffect } from "react"
import { iosKeyboardOffsetPx } from "@/lib/client/ios-keyboard"

/** Keeps CSS vars in sync with iOS Safari visualViewport (keyboard, dynamic toolbar). */
export function useIosVisualViewport(): void {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    let frame: number | undefined
    const apply = () => {
      frame = undefined
      const { height, offsetTop } = vv
      const keyboard = iosKeyboardOffsetPx(window.innerHeight, height, offsetTop)
      const style = document.documentElement.style
      style.setProperty("--ios-keyboard-offset", `${keyboard}px`)
      style.setProperty("--app-height", `${height}px`)
      style.setProperty("--app-top", `${offsetTop}px`)
    }
    const schedule = () => {
      frame ??= requestAnimationFrame(apply)
    }

    schedule()
    vv.addEventListener("resize", schedule)
    vv.addEventListener("scroll", schedule)
    window.addEventListener("resize", schedule)
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      vv.removeEventListener("resize", schedule)
      vv.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      document.documentElement.style.removeProperty("--ios-keyboard-offset")
      document.documentElement.style.removeProperty("--app-height")
      document.documentElement.style.removeProperty("--app-top")
    }
  }, [])
}
