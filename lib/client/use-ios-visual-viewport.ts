"use client"

import { useEffect } from "react"
import { iosKeyboardOffsetPx } from "@/lib/client/ios-keyboard"

/** Keeps CSS vars in sync with iOS Safari visualViewport (keyboard, dynamic toolbar). */
export function useIosVisualViewport(): void {
  useEffect(() => {
    const apply = () => {
      const vv = window.visualViewport
      if (!vv) {
        document.documentElement.style.removeProperty("--ios-keyboard-offset")
        document.documentElement.style.removeProperty("--app-height")
        document.documentElement.style.removeProperty("--app-top")
        return
      }
      const keyboard = iosKeyboardOffsetPx(window.innerHeight, vv.height, vv.offsetTop)
      document.documentElement.style.setProperty("--ios-keyboard-offset", `${keyboard}px`)
      document.documentElement.style.setProperty("--app-height", `${vv.height}px`)
      document.documentElement.style.setProperty("--app-top", `${vv.offsetTop}px`)
    }

    apply()
    const vv = window.visualViewport
    vv?.addEventListener("resize", apply)
    vv?.addEventListener("scroll", apply)
    window.addEventListener("resize", apply)
    return () => {
      vv?.removeEventListener("resize", apply)
      vv?.removeEventListener("scroll", apply)
      window.removeEventListener("resize", apply)
      document.documentElement.style.removeProperty("--ios-keyboard-offset")
      document.documentElement.style.removeProperty("--app-height")
      document.documentElement.style.removeProperty("--app-top")
    }
  }, [])
}
