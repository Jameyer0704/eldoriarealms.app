import { canonicalSpeakerName } from "@/lib/game/speaker-guard"
import type { StoryBlock } from "./types"

const CHOICES_TAIL = /\[CHOICES\][\s\S]*$/i
const DETAIL_PREFIX = /^detail:\s*/i
const SPEAKER_QUOTED = /^([^:]{1,40}):\s+"([\s\S]+)"\s*$/
const SHORT_SPEECH_TAG =
  /\b(she|he|they|it)\s+(says|said|asks|asked|whispers|whispered|murmurs|murmured|replies|replied|shouts|shouted)\b/i
const NAMED_SPEECH_TAG =
  /^"([^"]+)"\s*,?\s*([A-Za-z][A-Za-z\s.'-]{0,30}?)\s+(says|said|asks|asked|whispers|whispered|murmurs|murmured|replies|replied|shouts|shouted)\s*\.?\s*$/i

const STRAY_PRONOUN_LINE = /^(?:she|he|they|it)$/i

/** Drop lines that are only a pronoun token. Sentences that use the pronoun stay. */
export function stripStrayPronounTokens(narration: string): string {
  return narration
    .split("\n")
    .filter((line) => !STRAY_PRONOUN_LINE.test(line.trim()))
    .join("\n")
}

export function parseStoryBeat(narration: string): StoryBlock[] {
  const stripped = stripStrayPronounTokens(narration.replace(CHOICES_TAIL, "")).trim()
  const rawBlocks = stripped
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0)

  const blocks = rawBlocks.map((raw, index) =>
    classifyBlock(raw, index === rawBlocks.length - 1),
  )
  return capVisibleBlocks(carryForwardSpeakers(blocks))
}

function carryForwardSpeakers(blocks: StoryBlock[]): StoryBlock[] {
  let lastNamed: string | null = null
  return blocks.map((block) => {
    if (block.kind !== "dialogue") return block
    if (block.speaker) {
      lastNamed = block.speaker
      return block
    }
    if (!lastNamed) return block
    return { ...block, speaker: lastNamed }
  })
}

function classifyBlock(raw: string, isLast: boolean): StoryBlock {
  const text = stripLeadingHeader(raw)
  const dialogue = parseDialogue(text)
  if (dialogue) return dialogue

  if (DETAIL_PREFIX.test(text)) {
    const body = text.replace(DETAIL_PREFIX, "").trim()
    return makeDetail(body, body)
  }

  if (text.length > 280 && !(isLast && text.trimEnd().endsWith("?"))) {
    return makeDetail(text, text)
  }

  return { kind: "paragraph", text }
}

function stripLeadingHeader(block: string): string {
  const lines = block.split(/\n/)
  if (lines.length === 0) return block
  const first = lines[0]!.replace(/^#{1,6}\s+/, "")
  if (first !== lines[0]) {
    return [first, ...lines.slice(1)].join("\n").trim()
  }
  return block
}

function dialogueSpeaker(name: string | null | undefined): string | null {
  return canonicalSpeakerName(name)
}

function parseDialogue(text: string): StoryBlock | null {
  const speakerQuoted = text.match(SPEAKER_QUOTED)
  if (speakerQuoted) {
    return {
      kind: "dialogue",
      speaker: dialogueSpeaker(speakerQuoted[1]!.trim()),
      text: speakerQuoted[2]!.trim(),
    }
  }

  const namedTag = text.match(NAMED_SPEECH_TAG)
  if (namedTag) {
    return {
      kind: "dialogue",
      speaker: dialogueSpeaker(namedTag[2]!.trim()),
      text: cleanQuotedDialogue(namedTag[1]!.trim()),
    }
  }

  if (/^"[^"]+"\s*$/.test(text)) {
    return { kind: "dialogue", speaker: null, text: text.slice(1, -1).trim() }
  }

  const quotedWithTag = text.match(/^"([^"]+)"\s*,?\s*([\s\S]+)$/)
  if (quotedWithTag && SHORT_SPEECH_TAG.test(quotedWithTag[2]!)) {
    const tag = quotedWithTag[2]!
    const nameMatch = tag.match(/^([A-Za-z][A-Za-z\s.'-]{0,30}?)\s+(says|asks)/i)
    return {
      kind: "dialogue",
      speaker: dialogueSpeaker(nameMatch?.[1]?.trim() ?? null),
      text: cleanQuotedDialogue(quotedWithTag[1]!.trim()),
    }
  }

  return null
}

function cleanQuotedDialogue(line: string): string {
  return line.replace(/,\s*$/, "").trim()
}

function makeDetail(full: string, forBody: string): StoryBlock {
  const summary = firstSentence(full, 90)
  const body =
    forBody === full
      ? omitFirstSentence(full, summary).trim() || full
      : forBody.replace(DETAIL_PREFIX, "").trim()
  return {
    kind: "detail",
    summary: summary || full.slice(0, 90),
    body: body || full,
  }
}

function firstSentence(text: string, maxLen: number): string {
  const match = text.match(/^[\s\S]*?[.!?](?:\s|$)/)
  const sentence = (match ? match[0] : text).trim()
  if (sentence.length <= maxLen) return sentence
  const cut = sentence.slice(0, maxLen)
  const lastSpace = cut.lastIndexOf(" ")
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "…"
}

function omitFirstSentence(text: string, sentence: string): string {
  const normalized = sentence.replace(/…$/, "")
  if (text.startsWith(normalized)) {
    return text.slice(normalized.length).replace(/^[\s.!?]+/, "").trim()
  }
  const match = text.match(/^[\s\S]*?[.!?](?:\s|$)/)
  if (match) return text.slice(match[0].length).trim()
  return ""
}

function capVisibleBlocks(blocks: StoryBlock[]): StoryBlock[] {
  if (blocks.length <= 8) return blocks

  const last = blocks[blocks.length - 1]!
  const keepLastQuestion =
    last.kind === "paragraph" &&
    last.text.length <= 280 &&
    last.text.trimEnd().endsWith("?")

  if (keepLastQuestion) {
    const head = blocks.slice(0, 7)
    const tail = blocks.slice(7, -1)
    const folded = foldBlocksToDetail(tail)
    return folded ? [...head, folded, last] : [...head, last]
  }

  const head = blocks.slice(0, 7)
  const tail = blocks.slice(7)
  const folded = foldBlocksToDetail(tail)
  return folded ? [...head, folded] : head
}

function foldBlocksToDetail(blocks: StoryBlock[]): StoryBlock | null {
  if (blocks.length === 0) return null
  const body = blocks.map(blockToPlain).join("\n\n").trim()
  const summary = firstSentence(body, 90)
  return { kind: "detail", summary: summary || body.slice(0, 90), body }
}

export function blockToPlain(block: StoryBlock): string {
  if (block.kind === "paragraph") return block.text
  if (block.kind === "dialogue") {
    const who = block.speaker ? `${block.speaker}: ` : ""
    return `${who}"${block.text}"`
  }
  return block.body ? `${block.summary}\n\n${block.body}` : block.summary
}