"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { useEffect, useRef, useState } from "react"

export function useSceneMotion(reducedMotionProp?: boolean, pauseWhenHidden = true) {
  const systemReduced = useReducedMotion()
  const reduced = reducedMotionProp ?? systemReduced
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!pauseWhenHidden) return
    const node = rootRef.current
    if (!node) return
    let visible = true
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
        setPaused(!visible || document.hidden)
      },
      { threshold: 0.05 },
    )
    io.observe(node)
    const onVis = () => setPaused(!visible || document.hidden)
    document.addEventListener("visibilitychange", onVis)
    return () => {
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [pauseWhenHidden])

  return { rootRef, reduced, paused }
}