"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  extendToWordBoundary,
  graphemeLength,
  graphemesToRevealThisFrame,
  sharedPrefixLength,
  sliceGraphemes,
} from "@/lib/client/typing-reveal"

export interface TypingRevealResult {
  visible: string
  skip: () => void
  isCaughtUp: boolean
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Gradually reveals streaming narration without restarting when SSE appends text.
 * Driven by requestAnimationFrame; tap skip() to show the full buffer instantly.
 */
export function useTypingReveal(
  fullText: string | null | undefined,
  active: boolean,
): TypingRevealResult {
  const [visible, setVisible] = useState("")
  const targetRef = useRef("")
  const visibleGraphemesRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number | null>(null)
  const activeRef = useRef(active)
  const reducedMotionRef = useRef(false)

  useEffect(() => {
    activeRef.current = active
  }, [active])

  const syncVisible = useCallback((text: string, graphemeCount: number) => {
    const next = sliceGraphemes(text, graphemeCount)
    visibleGraphemesRef.current = graphemeCount
    setVisible(next)
  }, [])

  const skip = useCallback(() => {
    const target = targetRef.current
    if (!target) return
    syncVisible(target, graphemeLength(target))
  }, [syncVisible])

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion()
  }, [])

  useEffect(() => {
    const target = fullText ?? ""
    const prevTarget = targetRef.current

    if (!active || !target) {
      targetRef.current = target
      if (!target) {
        visibleGraphemesRef.current = 0
        setVisible("")
      } else if (!active) {
        syncVisible(target, graphemeLength(target))
      }
      return
    }

    if (target.length < prevTarget.length || !target.startsWith(prevTarget.slice(0, sharedPrefixLength(prevTarget, target)))) {
      const prefixChars = sharedPrefixLength(sliceGraphemes(prevTarget, visibleGraphemesRef.current), target)
      const prefixGraphemes = graphemeLength(target.slice(0, prefixChars))
      visibleGraphemesRef.current = Math.min(visibleGraphemesRef.current, prefixGraphemes)
    }

    targetRef.current = target

    if (reducedMotionRef.current) {
      syncVisible(target, graphemeLength(target))
      return
    }

    syncVisible(target, visibleGraphemesRef.current)
  }, [fullText, active, syncVisible])

  useEffect(() => {
    if (!active || !fullText) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      lastFrameRef.current = null
      return
    }

    if (reducedMotionRef.current) {
      syncVisible(fullText, graphemeLength(fullText))
      return
    }

    const frame = (now: number) => {
      const target = targetRef.current
      if (!activeRef.current || !target) {
        rafRef.current = null
        return
      }

      const last = lastFrameRef.current ?? now
      const deltaMs = Math.min(48, Math.max(8, now - last))
      lastFrameRef.current = now

      const targetLen = graphemeLength(target)
      const backlog = targetLen - visibleGraphemesRef.current
      if (backlog <= 0) {
        rafRef.current = requestAnimationFrame(frame)
        return
      }

      const step = graphemesToRevealThisFrame({ backlogGraphemes: backlog, deltaMs })
      let nextGraphemes = visibleGraphemesRef.current + step

      if (backlog < 96 && step <= 4) {
        const charIndex = sliceGraphemes(target, nextGraphemes).length
        const extendedChars = extendToWordBoundary(target, charIndex)
        const extendedGraphemes = graphemeLength(target.slice(0, extendedChars))
        if (extendedGraphemes > visibleGraphemesRef.current && extendedGraphemes - nextGraphemes <= 3) {
          nextGraphemes = extendedGraphemes
        }
      }

      nextGraphemes = Math.min(targetLen, nextGraphemes)
      if (nextGraphemes !== visibleGraphemesRef.current) {
        syncVisible(target, nextGraphemes)
      }

      rafRef.current = requestAnimationFrame(frame)
    }

    rafRef.current = requestAnimationFrame(frame)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastFrameRef.current = null
    }
  }, [active, fullText, syncVisible])

  const display = visible || (active ? "" : fullText ?? "")
  const isCaughtUp = !fullText || graphemeLength(display) >= graphemeLength(fullText)

  return {
    visible: display,
    skip,
    isCaughtUp,
  }
}