/** Scroll the narration log to the newest content (Radix ScrollArea viewport). */
export function scrollStoryLogToEnd(root: HTMLDivElement | null): void {
  if (!root) return
  const viewport =
    root.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? root
  viewport.scrollTop = viewport.scrollHeight
}