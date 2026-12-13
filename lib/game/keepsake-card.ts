import { CODE_RE } from "@/lib/affiliates/constants"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export interface KeepsakeShareTarget {
  url: string
  kind: "referral" | "home"
}

export function keepsakeShareUrl(input: {
  origin: string
  affiliateCode: string | null
  affiliateStatus: string | null
}): KeepsakeShareTarget {
  const origin = input.origin.replace(/\/$/, "") + "/"
  const code = input.affiliateCode?.trim() ?? ""
  if (input.affiliateStatus === "active" && code && CODE_RE.test(code)) {
    return { url: `${origin.replace(/\/$/, "")}/r/${code}`, kind: "referral" }
  }
  return { url: origin, kind: "home" }
}

const CHOICE_BLOCK = /\[CHOICES\][\s\S]*$/i

export function keepsakeQuote(raw: string, max = 180): string {
  let text = decodeNarrationMessage(raw).narration
  text = text.replace(CHOICE_BLOCK, "").replace(/\s+/g, " ").trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trim()}…`
}

export function keepsakeShareText(input: {
  quote: string
  characterName: string | null
  chapterTitle: string
  url: string
}): string {
  const who = [input.characterName, input.chapterTitle].filter(Boolean).join(", ")
  return `${input.quote}\n— ${who}\n${input.url}`
}