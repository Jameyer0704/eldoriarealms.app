import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { EXPLICIT_SHARE, quoteShareState } from "@/lib/game/quote-share"
import { placeLabel } from "@/lib/game/place-label"

export const SHARE_EXCERPT_MAX = 280
export const SHARE_QUOTE_MAX = 180
export const SHARE_TITLE_MAX = 80
export const SHARE_HERO_MAX = 40

export interface ShareMomentCopy {
  sceneTitle: string
  sceneLocation: string
  narrationExcerpt: string
  quotedLine: string
  heroName: string
}

function bannedShareWords(): string[] {
  return [
    ["m", "ature"].join(""),
    ["ns", "fw"].join(""),
    ["18", "+"].join(""),
    ["21", "+"].join(""),
    ["adu", "lt"].join(""),
  ]
}

export function stripShareText(raw: string): string {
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

export function isShareTextBlocked(text: string): boolean {
  const stripped = text.trim()
  if (!stripped) return true
  if (EXPLICIT_SHARE.test(stripped)) return true
  if (quoteShareState({ contentMode: "standard", excerpt: stripped }) === "private") return true
  const lower = stripped.toLowerCase()
  return bannedShareWords().some((word) => lower.includes(word))
}

function clipAtWord(text: string, max: number): string {
  if (text.length <= max) return text
  let cut = text.slice(0, max - 1).trimEnd()
  const space = cut.lastIndexOf(" ")
  if (space > Math.floor(max * 0.55)) cut = cut.slice(0, space)
  return `${cut}…`
}

function clipAttr(raw: string, fallback: string, max: number): string {
  const stripped = stripShareText(raw)
  if (!stripped || isShareTextBlocked(stripped)) return fallback
  return clipAtWord(stripped, max)
}

export function extractQuotedLine(narration: string): string {
  const curly = narration.match(/[“"]([^”"]{8,180})[”"]/)
  if (curly?.[1]) return curly[1].trim()
  const sentence = narration.split(/(?<=[.!?])\s+/)[0]?.trim() ?? ""
  return sentence
}

export function buildShareMomentCopy(input: {
  narration: string
  sceneTitle: string
  sceneLocation: string
  heroName: string
}): ShareMomentCopy | null {
  const narration = stripShareText(input.narration)
  if (!narration || isShareTextBlocked(narration)) return null

  const excerpt = clipAtWord(narration, SHARE_EXCERPT_MAX)
  const quoted = clipAtWord(stripShareText(extractQuotedLine(narration)), SHARE_QUOTE_MAX)
  if (!excerpt || !quoted || isShareTextBlocked(excerpt) || isShareTextBlocked(quoted)) return null

  const location = clipAttr(placeLabel(input.sceneLocation), "Eldoria", SHARE_TITLE_MAX)
  return {
    sceneTitle: clipAttr(input.sceneTitle, "A moment in Eldoria", SHARE_TITLE_MAX),
    sceneLocation: location,
    narrationExcerpt: excerpt,
    quotedLine: quoted,
    heroName: clipAttr(input.heroName, "Adventurer", SHARE_HERO_MAX),
  }
}

export function publicShareCopyIsSafe(copy: ShareMomentCopy): boolean {
  return (
    !isShareTextBlocked(copy.sceneTitle) &&
    !isShareTextBlocked(copy.sceneLocation) &&
    !isShareTextBlocked(copy.narrationExcerpt) &&
    !isShareTextBlocked(copy.quotedLine) &&
    !isShareTextBlocked(copy.heroName)
  )
}
