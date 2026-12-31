import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import type { NarrationChoice, NarrationNpcVoice, NarrationPath, NarrationStake } from "@/lib/game/narration/types"

export const LOOK_A_TAG = /\b([A-Za-z][A-Za-z]+(?:\s+[A-Za-z][A-Za-z]+)?)\s*(?:·\s*)?DC\s*(\d{1,2})\b/

const PATH_ORDER: NarrationPath[] = ["romantic", "adventure", "tactical"]
const STAKE_BY_PATH: Record<NarrationPath, NarrationStake> = {
  romantic: "heart",
  adventure: "wit",
  tactical: "risk",
}
const PATH_BY_STAKE: Record<string, NarrationPath> = {
  heart: "romantic",
  romantic: "romantic",
  wit: "adventure",
  adventure: "adventure",
  risk: "tactical",
  tactical: "tactical",
}

const SKILL_BY_PATH: Record<NarrationPath, { skill: string; dc: number }> = {
  romantic: { skill: "Persuasion", dc: 12 },
  adventure: { skill: "Perception", dc: 13 },
  tactical: { skill: "Insight", dc: 12 },
}

export function lookASkillTag(skill: string, dc: number): string {
  return `${skill} · DC ${dc}`
}

export function parseSkillTag(line: string): { skill: string; dc: number; tag: string } | null {
  const match = line.match(LOOK_A_TAG)
  if (!match) return null
  const skill = match[1]!.trim()
  const dc = Number(match[2])
  if (!skill || !Number.isFinite(dc)) return null
  return { skill, dc, tag: lookASkillTag(skill, dc) }
}

export function stripChoiceMarkup(line: string): string {
  return line
    .replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "")
    .replace(/^\s*(?:risk|heart|wit|romantic|adventure|tactical)\s*:\s*/i, "")
    .replace(/\s*\[(?:[^\]]+)\]\s*$/g, "")
    .replace(/\s*\((?:[A-Za-z][A-Za-z\s]+(?:·\s*)?DC\s*\d{1,2})\)\s*$/i, "")
    .replace(/\s+[—–-]\s+[A-Za-z][A-Za-z\s]+(?:·\s*)?DC\s*\d{1,2}\s*$/i, "")
    .trim()
}

export function formatChoiceLine(choice: NarrationChoice): string {
  return `${choice.stake}: ${choice.text} [${choice.tag}]`
}

export function parseNarrationChoice(line: string, index: number): NarrationChoice | null {
  const raw = line.trim()
  if (!raw) return null
  const stakeMatch = raw.match(/^\s*(risk|heart|wit|romantic|adventure|tactical)\s*:\s*(.*)$/i)
  const path = stakeMatch
    ? (PATH_BY_STAKE[stakeMatch[1]!.toLowerCase()] ?? PATH_ORDER[index % 3]!)
    : PATH_ORDER[index % 3]!
  const body = stakeMatch ? stakeMatch[2]! : raw
  const parsedTag = parseSkillTag(body) ?? parseSkillTag(raw)
  const fallback = SKILL_BY_PATH[path]
  const text = stripChoiceMarkup(body)
  if (!text) return null
  const skill = parsedTag?.skill ?? fallback.skill
  const dc = parsedTag?.dc ?? fallback.dc
  return {
    path,
    stake: STAKE_BY_PATH[path],
    text,
    skill,
    dc,
    tag: lookASkillTag(skill, dc),
  }
}

function sceneNpcName(facts: AuthoritativeTurnFacts, present?: NarrationNpcVoice[]): string | null {
  if (present?.[0]?.name) return present[0].name
  if (facts.interactedNpcId) return facts.interactedNpcId.replaceAll("_", " ")
  if (facts.presentNpcIds[0]) return facts.presentNpcIds[0].replaceAll("_", " ")
  return null
}

export function fallbackPathChoices(
  facts: AuthoritativeTurnFacts,
  present?: NarrationNpcVoice[],
): NarrationChoice[] {
  const npc = sceneNpcName(facts, present)
  const place = facts.locationLabel
  const romanticText = npc
    ? `Tell ${npc} you are still here and ask what they need.`
    : `Offer a kind word to whoever is watching from ${place}.`
  const adventureText = `Search ${place} for the detail everyone else missed.`
  const tacticalText = `Hold still, watch the exits, and wait for the room to show its hand.`
  return [
    {
      path: "romantic",
      stake: "heart",
      text: romanticText,
      skill: "Persuasion",
      dc: 12,
      tag: lookASkillTag("Persuasion", 12),
    },
    {
      path: "adventure",
      stake: "wit",
      text: adventureText,
      skill: "Perception",
      dc: 13,
      tag: lookASkillTag("Perception", 13),
    },
    {
      path: "tactical",
      stake: "risk",
      text: tacticalText,
      skill: "Insight",
      dc: 12,
      tag: lookASkillTag("Insight", 12),
    },
  ]
}

export function ensureThreePathChoices(
  lines: readonly string[],
  facts: AuthoritativeTurnFacts,
  present?: NarrationNpcVoice[],
): NarrationChoice[] {
  const parsed = lines
    .map((line, index) => parseNarrationChoice(line, index))
    .filter((choice): choice is NarrationChoice => Boolean(choice))

  const byPath = new Map<NarrationPath, NarrationChoice>()
  for (const choice of parsed) {
    if (!byPath.has(choice.path)) byPath.set(choice.path, choice)
  }

  const fallbacks = fallbackPathChoices(facts, present)
  return PATH_ORDER.map((path, index) => {
    const existing = byPath.get(path) ?? parsed[index]
    const fallback = fallbacks[index]!
    if (!existing) return fallback
    const skill = existing.skill || fallback.skill
    const dc = existing.dc || fallback.dc
    return {
      path,
      stake: STAKE_BY_PATH[path],
      text: existing.text,
      skill,
      dc,
      tag: lookASkillTag(skill, dc),
    }
  })
}

export function formatChoiceBlock(choices: readonly NarrationChoice[]): string {
  return ["[CHOICES]", ...choices.map(formatChoiceLine)].join("\n")
}

export function choicesAreDistinct(choices: readonly NarrationChoice[]): boolean {
  const texts = choices.map((choice) => choice.text.trim().toLowerCase())
  const paths = new Set(choices.map((choice) => choice.path))
  return choices.length === 3 && new Set(texts).size === 3 && paths.size === 3
}
