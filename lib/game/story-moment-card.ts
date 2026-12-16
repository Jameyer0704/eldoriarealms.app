import { PUBLIC_HOST } from "@/lib/seo/default-origin"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { EXPLICIT_SHARE, quoteShareState } from "@/lib/game/quote-share"

export const STORY_MOMENT_WIDTH = 1080
export const STORY_MOMENT_HEIGHT = 1350
export const STORY_MOMENT_QUOTE_LINES = 8
export const STORY_MOMENT_QUOTE_CHARS = 28
export const STORY_MOMENT_ATTR_CHARS = 36
export const STORY_MOMENT_FILE = "eldoria-story-moment.png"
export const STORY_MOMENT_PUBLIC_HOST = PUBLIC_HOST
export const STORY_MOMENT_PUBLIC_URL = `https://${STORY_MOMENT_PUBLIC_HOST}`

export interface StoryMomentInput {
  excerpt: string
  campaignTitle: string
  heroName: string
  worldName: string
  reactionLabel?: string
  turnNumber?: number
  isMatureSession: boolean
}

export interface StoryMomentCard {
  lines: string[]
  heroName: string
  campaignTitle: string
  worldName: string
  reactionLabel: string | null
  turnNumber: number | null
  footerHost: string
}

function shareBannedWords(): string[] {
  return [
    ["m", "ature"].join(""),
    ["ns", "fw"].join(""),
    ["18", "+"].join(""),
    ["21", "+"].join(""),
    ["adu", "lt"].join(""),
  ]
}

const ART_LEAK = ["lookvibe", "formatgender", "formatappearance", "__char_meta"]

function stripMarkup(raw: string): string {
  let narration = decodeNarrationMessage(typeof raw === "string" ? raw : "").narration
  narration = narration.replace(/\[CHOICES\][\s\S]*$/i, "").replace(/__choices__[\s\S]*$/i, "")
  return narration
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[*_~`]/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function rejected(stripped: string): boolean {
  if (!stripped) return true
  if (EXPLICIT_SHARE.test(stripped)) return true
  if (quoteShareState({ contentMode: "standard", excerpt: stripped }) === "private") return true
  const lower = stripped.toLowerCase()
  if (shareBannedWords().some((word) => lower.includes(word))) return true
  if (ART_LEAK.some((word) => lower.includes(word))) return true
  return false
}

function wrapLines(text: string, width: number, maxLines: number): string[] {
  const words = text.split(" ").filter(Boolean)
  const lines: string[] = []
  let current = ""
  let index = 0
  while (index < words.length && lines.length < maxLines) {
    const rawWord = words[index]!
    const piece = rawWord.length > width ? `${rawWord.slice(0, Math.max(1, width - 1))}…` : rawWord
    const next = current ? `${current} ${piece}` : piece
    if (next.length <= width) {
      current = next
      index += 1
      continue
    }
    if (current) {
      lines.push(current)
      current = ""
      continue
    }
    lines.push(piece.slice(0, width))
    index += 1
    current = ""
  }
  if (current && lines.length < maxLines) lines.push(current)
  const fitted = lines.slice(0, maxLines)
  const joined = fitted.join(" ")
  const fullJoined = words.join(" ")
  if (joined.replace(/…$/, "") !== fullJoined && fitted.length > 0) {
    const last = fitted[fitted.length - 1]!
    const room = Math.max(1, width - 1)
    fitted[fitted.length - 1] = `${last.slice(0, room).trimEnd()}…`
  }
  return fitted.filter((line) => line.length > 0 && line.length <= width)
}

function clipAttr(raw: string | undefined, fallback: string | null): string | null {
  const stripped = stripMarkup(raw ?? "")
  if (!stripped) return fallback
  if (rejected(stripped)) return fallback
  if (stripped.length <= STORY_MOMENT_ATTR_CHARS) return stripped
  return `${stripped.slice(0, STORY_MOMENT_ATTR_CHARS - 1).trimEnd()}…`
}

function clipTurn(value: number | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  const turn = Math.trunc(value)
  if (turn < 1 || turn > 999) return null
  return turn
}

export function buildStoryMomentCard(input: StoryMomentInput): StoryMomentCard | null {
  if (input.isMatureSession) return null
  const stripped = stripMarkup(input.excerpt)
  if (rejected(stripped)) return null
  const lines = wrapLines(stripped, STORY_MOMENT_QUOTE_CHARS, STORY_MOMENT_QUOTE_LINES)
  if (lines.length === 0) return null
  return {
    lines,
    heroName: clipAttr(input.heroName, "Adventurer") ?? "Adventurer",
    campaignTitle: clipAttr(input.campaignTitle, "Adventure") ?? "Adventure",
    worldName: clipAttr(input.worldName, "Eldoria") ?? "Eldoria",
    reactionLabel: input.reactionLabel ? clipAttr(input.reactionLabel, null) : null,
    turnNumber: clipTurn(input.turnNumber),
    footerHost: STORY_MOMENT_PUBLIC_HOST,
  }
}

export function storyMomentShareText(card: StoryMomentCard): string {
  const lines = [
    ...card.lines,
    card.heroName,
    card.campaignTitle,
    card.worldName,
    card.reactionLabel ?? "",
    card.turnNumber ? `Turn ${card.turnNumber}` : "",
    STORY_MOMENT_PUBLIC_URL,
  ].filter(Boolean)
  return lines.join("\n")
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function storyMomentSvg(input: StoryMomentInput): string | null {
  const card = buildStoryMomentCard(input)
  if (!card) return null
  const quote = card.lines
    .map((line, index) => {
      const y = 280 + index * 56
      return `  <text x="540" y="${y}" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="40">${xmlEscape(line)}</text>`
    })
    .join("\n")
  const reaction = card.reactionLabel
    ? `  <text x="540" y="1000" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(card.reactionLabel)}</text>\n`
    : ""
  const turn = card.turnNumber
    ? `  <text x="540" y="1080" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(`Turn ${card.turnNumber}`)}</text>\n`
    : ""
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${STORY_MOMENT_WIDTH}" height="${STORY_MOMENT_HEIGHT}" viewBox="0 0 ${STORY_MOMENT_WIDTH} ${STORY_MOMENT_HEIGHT}">
  <rect width="${STORY_MOMENT_WIDTH}" height="${STORY_MOMENT_HEIGHT}" fill="#0d0d14"/>
  <rect x="48" y="48" width="984" height="1254" fill="none" stroke="#e4c27a" stroke-width="4"/>
  <text x="540" y="160" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="700">ELDORIA</text>
${quote}
  <text x="540" y="780" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(card.heroName)}</text>
  <text x="540" y="850" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(card.campaignTitle)}</text>
  <text x="540" y="920" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(card.worldName)}</text>
${reaction}${turn}  <text x="540" y="1240" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="28">${STORY_MOMENT_PUBLIC_HOST}</text>
</svg>`
}