import { sanitizeStoryText } from "@/components/story/sanitize-story"
import type { StorySpeaker } from "@/components/story/types"

const SPEECH_VERB =
  "says|said|asks|asked|whispers|whispered|murmurs|murmured|replies|replied|calls|called"

export interface ParsedStoryBlock {
  kind: "paragraph" | "dialogue"
  text: string
  speaker: string | null
}

export function parseStoryBlocks(
  raw: string,
  fallbackSpeaker?: StorySpeaker | null,
): ParsedStoryBlock[] {
  const text = sanitizeStoryText(raw)
  if (!text) return []
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .flatMap((block) => classifyBlock(block, fallbackSpeaker?.name ?? null))
}

function classifyBlock(block: string, fallbackSpeaker: string | null): ParsedStoryBlock[] {
  const labeled = block.match(/^(.{1,40}?):\s+[“"]([\s\S]+)[”"]\s*$/)
  if (labeled) {
    return [
      {
        kind: "dialogue",
        speaker: labeled[1]!.trim(),
        text: labeled[2]!.trim(),
      },
    ]
  }

  const tagged = block.match(
    new RegExp(
      `^[“"]([\\s\\S]+?)[”"]\\s*,?\\s*([A-Z][A-Za-z.'-]+(?:\\s+[A-Z][A-Za-z.'-]+)?)\\s+(?:${SPEECH_VERB})\\b([\\s\\S]*)$`,
    ),
  )
  if (tagged) {
    const blocks: ParsedStoryBlock[] = [
      {
        kind: "dialogue",
        speaker: tagged[2]!.trim(),
        text: tagged[1]!.trim(),
      },
    ]
    const rest = tagged[3]?.replace(/^[,.\s]+/, "").trim()
    if (rest) blocks.push(...classifyBlock(rest, tagged[2]!.trim()))
    return blocks
  }

  if (/^[“"][\s\S]+[”"]$/.test(block) && fallbackSpeaker) {
    return [
      {
        kind: "dialogue",
        speaker: fallbackSpeaker,
        text: block.replace(/^[“"]|[”"]$/g, "").trim(),
      },
    ]
  }

  return [{ kind: "paragraph", text: block, speaker: fallbackSpeaker }]
}

export function slugFromSpeakerName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}
