"use client"

import { useEffect, type RefObject } from "react"

const KEYBOARD_OPEN_PX = 80

function layoutMode(): "stack" | "split" | "landscape" {
  if (typeof window === "undefined") return "stack"
  const landscapePhone =
    window.matchMedia("(orientation: landscape) and (max-height: 500px)").matches &&
    window.innerWidth < 1024
  if (landscapePhone) return "landscape"
  if (window.innerWidth >= 1024) return "split"
  return "stack"
}

/** Sync visualViewport size, offset, and keyboard state onto the shell root. */
export function useGameShellViewport(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const viewport = window.visualViewport
    let frame = 0

    const apply = () => {
      frame = 0
      const height = viewport?.height ?? window.innerHeight
      const offsetTop = viewport?.offsetTop ?? 0
      const keyboard = Math.max(0, window.innerHeight - height - offsetTop)
      root.style.setProperty("--shell-vv-height", `${Math.round(height)}px`)
      root.style.setProperty("--shell-vv-top", `${Math.round(offsetTop)}px`)
      root.dataset.keyboard = keyboard > KEYBOARD_OPEN_PX ? "open" : "closed"
      root.dataset.layout = layoutMode()
    }

    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(apply)
    }

    apply()
    viewport?.addEventListener("resize", schedule)
    viewport?.addEventListener("scroll", schedule)
    window.addEventListener("resize", schedule)
    window.addEventListener("orientationchange", schedule)

    const header = root.querySelector<HTMLElement>("[data-shell-region='header']")
    const syncHeader = () => {
      if (!header) return
      const rootBox = root.getBoundingClientRect()
      const headerBox = header.getBoundingClientRect()
      root.style.setProperty("--shell-header-height", `${Math.round(headerBox.height)}px`)
      root.style.setProperty(
        "--shell-help-top",
        `${Math.round(headerBox.bottom - rootBox.top)}px`,
      )
    }
    const observer =
      header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncHeader) : null
    if (header && observer) {
      observer.observe(header)
      observer.observe(root)
      syncHeader()
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      viewport?.removeEventListener("resize", schedule)
      viewport?.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("orientationchange", schedule)
      observer?.disconnect()
    }
  }, [rootRef])
}
