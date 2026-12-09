"use client"

import { cn } from "@/lib/utils"

/**
 * Streaming narration — plain text only (no markdown) so formatting never flickers mid-word.
 * Optional soft emphasis on the last few characters without per-char layout animation.
 */
export function StreamingInkText({ text, className }: { text: string; className?: string }) {
  if (!text) return null
  const tailLen = Math.min(10, text.length)
  const stable = text.slice(0, text.length - tailLen)
  const tail = text.slice(text.length - tailLen)

  return (
    <span className={cn("motion-ink-stream", className)}>
      {stable}
      {tail ? <span className="text-foreground/90">{tail}</span> : null}
    </span>
  )
}