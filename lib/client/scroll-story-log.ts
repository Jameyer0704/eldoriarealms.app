function getViewport(root: HTMLDivElement | null): HTMLElement | null {
  if (!root) return null
  return root.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? root
}

/** Scroll the narration log to the newest content (Radix ScrollArea viewport). */
export function scrollStoryLogToEnd(root: HTMLDivElement | null): void {
  const viewport = getViewport(root)
  if (viewport) viewport.scrollTop = viewport.scrollHeight
}

/** True when the reader is already at (or near) the bottom of the log. */
export function isStoryLogNearEnd(root: HTMLDivElement | null, threshold = 120): boolean {
  const viewport = getViewport(root)
  if (!viewport) return true
  return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= threshold
}

/** Subscribe to scrolls on the log viewport; returns an unsubscribe fn. */
export function onStoryLogScroll(root: HTMLDivElement | null, cb: () => void): () => void {
  const viewport = getViewport(root)
  if (!viewport) return () => {}
  viewport.addEventListener("scroll", cb, { passive: true })
  return () => viewport.removeEventListener("scroll", cb)
}

// A loaded chapter should open on the prose, even when choices and share
// controls extend beyond a phone viewport.
export function showLatestScene(root: HTMLDivElement | null) {
  const viewport = getViewport(root)
  const scenes = viewport?.querySelectorAll<HTMLElement>('[data-story-event="narration"]')
  const latest = scenes?.[scenes.length - 1]
  if (!viewport || !latest) return false
  viewport.scrollTop += latest.getBoundingClientRect().top - viewport.getBoundingClientRect().top
  return true
}
