import type { BookmarkContentMode } from "@/lib/game/story-bookmarks"

export const EXPLICIT_SHARE =
  /\b(orgasm|erection|penis|vagina|clitoris|blowjob|handjob|cumshot)\b|\b(cock|pussy|cunt)\b/i

export const QUOTE_PRIVATE_NOTE =
  "This page stays in your journal. Public cards are for scenes you would read aloud."

export function quoteShareState(input: {
  contentMode: BookmarkContentMode
  excerpt: string
}): "public" | "private" {
  if (input.contentMode === "mature") return "private"
  if (EXPLICIT_SHARE.test(input.excerpt)) return "private"
  return "public"
}

export function quoteShareText(input: { excerpt: string; scene: string; url: string }): string {
  const where = input.scene.trim() || "Eldoria"
  return `"${input.excerpt}"\n— ${where}\n${input.url}`
}