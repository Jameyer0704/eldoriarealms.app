"use client"

import { stripStoryMarkdown } from "@/lib/game/story-markdown"
import { cn } from "@/lib/utils"

/**
 * Streaming narration — plain text only (no markdown) so formatting never flickers mid-word.
 * Optional soft emphasis on the last few characters without per-char layout animation.
 */
export function StreamingInkText({ text, className }: { text: string; className?: string }) {
  if (!text) return null
  const visible = stripStoryMarkdown(text)
  if (!visible) return null
  const tailLen = Math.min(10, visible.length)
  const stable = visible.slice(0, visible.length - tailLen)
  const tail = visible.slice(visible.length - tailLen)

  return (
    <span className={cn("motion-ink-stream", className)}>
      {stable}
      {tail ? <span className="text-foreground/90">{tail}</span> : null}
    </span>
  )
}