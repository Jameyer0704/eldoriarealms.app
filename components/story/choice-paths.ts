import { sanitizeStoryText } from "@/components/story/sanitize-story"
import type { StoryChoice, StoryPath } from "@/components/story/types"

const STAKE_PREFIX = /^\s*(risk|heart|wit|romantic|adventure|tactical)\s*:\s*(.*)$/i

const PATH_BY_STAKE: Record<string, StoryPath> = {
  heart: "romantic",
  romantic: "romantic",
  wit: "adventure",
  adventure: "adventure",
  risk: "tactical",
  tactical: "tactical",
}

const PATH_ORDER: StoryPath[] = ["romantic", "adventure", "tactical"]

export const STORY_PATH_LABEL: Record<StoryPath, string> = {
  romantic: "Romantic",
  adventure: "Adventure",
  tactical: "Tactical",
}

export function parseChoiceLine(line: string, index: number): StoryChoice {
  const clean = sanitizeStoryText(line)
  const match = clean.match(STAKE_PREFIX)
  if (match) {
    const path = PATH_BY_STAKE[match[1]!.toLowerCase()] ?? PATH_ORDER[index % 3]!
    return { path, text: sanitizeStoryText(match[2] ?? "") }
  }
  return { path: PATH_ORDER[index % 3]!, text: clean }
}

export function choicesFromLines(lines: string[]): StoryChoice[] {
  const parsed = lines
    .map((line, index) => parseChoiceLine(line, index))
    .filter((choice) => choice.text.length > 0)
    .slice(0, 3)

  const used = new Set(parsed.map((choice) => choice.path))
  return parsed.map((choice, index) => {
    if (parsed.filter((row) => row.path === choice.path).length === 1) return choice
    const fallback = PATH_ORDER.find((path) => !used.has(path)) ?? PATH_ORDER[index % 3]!
    used.add(fallback)
    return { ...choice, path: fallback }
  })
}
