/** True when a key event should type instead of moving the hero. */
export function isTypingTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== "object") return false
  const node = target as { tagName?: string; isContentEditable?: boolean }
  if (node.isContentEditable) return true
  const tag = node.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT"
}

export function movementKeysBlocked(event: {
  target?: EventTarget | null
  isComposing?: boolean
}): boolean {
  if (event.isComposing) return true
  if (isTypingTarget(event.target)) return true
  if (typeof document !== "undefined" && isTypingTarget(document.activeElement)) return true
  return false
}
