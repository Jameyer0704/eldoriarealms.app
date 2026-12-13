export interface GameShortcutInput {
  key: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  isComposing?: boolean
  repeat?: boolean
  composerFocused?: boolean
  submitInFlight?: boolean
  searchOpen?: boolean
  drawerOpen?: boolean
}

export type GameShortcutId = "search" | "submit" | "dismiss"

export interface GameShortcut {
  id: GameShortcutId
  blockDefault: true
}

export function matchGameShortcut(event: GameShortcutInput): GameShortcut | null {
  if (!event || event.isComposing || event.repeat) return null
  const key = event.key
  const command = Boolean(event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey
  if (command && (key === "k" || key === "K")) return { id: "search", blockDefault: true }
  if (command && key === "Enter" && event.composerFocused && !event.submitInFlight) {
    return { id: "submit", blockDefault: true }
  }
  if (
    key === "Escape" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    (event.searchOpen || event.drawerOpen)
  ) {
    return { id: "dismiss", blockDefault: true }
  }
  return null
}