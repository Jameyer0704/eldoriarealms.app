"use client"

import { useMemo, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Soft ink fade on freshly revealed streaming narration characters. */
export function StreamingInkText({ text, className }: { text: string; className?: string }) {
  const nodes = useMemo(() => inkSegments(text), [text])
  return <span className={cn("motion-ink-stream", className)}>{nodes}</span>
}

function inkSegments(text: string): ReactNode {
  if (!text) return null
  const tailLen = Math.min(48, Math.max(12, Math.floor(text.length * 0.08)))
  const stable = text.slice(0, -tailLen)
  const tail = text.slice(-tailLen)
  const spans: ReactNode[] = []
  if (stable) spans.push(stable)
  if (tail) {
    for (let i = 0; i < tail.length; i++) {
      spans.push(
        <span
          key={`${text.length}-${i}`}
          className="motion-ink-char"
          style={{ animationDelay: `${i * 18}ms` }}
        >
          {tail[i]}
        </span>,
      )
    }
  }
  return spans
}