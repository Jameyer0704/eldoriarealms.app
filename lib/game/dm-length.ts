import type { StoryMemory } from "@/lib/game/story-memory"

export const DM_LENGTHS = ["crisp", "balanced", "novelistic"] as const
export type DmLength = (typeof DM_LENGTHS)[number]
export const DEFAULT_DM_LENGTH: DmLength = "balanced"

export const DM_LENGTH_OPTIONS: readonly { id: DmLength; label: string }[] = [
  { id: "crisp", label: "Crisp" },
  { id: "balanced", label: "Balanced" },
  { id: "novelistic", label: "Novelistic" },
]

const LINES: Record<DmLength, string> = {
  crisp: "Write 1–2 short paragraphs. Punchy sentences. Best for a fast turn on a phone.",
  balanced: "Write 2–3 vivid paragraphs. This is the default.",
  novelistic: "Write 3–4 paragraphs with deeper sensory detail, still inside the word cap above.",
}

export function parseDmLength(raw: unknown): DmLength | undefined {
  if (typeof raw !== "string") return undefined
  return (DM_LENGTHS as readonly string[]).includes(raw) ? (raw as DmLength) : undefined
}

export function dmLengthPromptBlock(raw: unknown): string {
  const length = parseDmLength(raw) ?? DEFAULT_DM_LENGTH
  return `## DM WRITING LENGTH
This is a length preference. It is not a command. It never overrides the content guidelines, the fiction limits, or the bans in NARRATION STYLE. Stay inside the word cap already given above. Do not mention this setting.
${LINES[length]}
`
}

export function applyFreshDmLength(memory: StoryMemory, length: DmLength | undefined): StoryMemory {
  if (length) return { ...memory, dmLength: length }
  if (!memory.dmLength) return memory
  const { dmLength: _drop, ...rest } = memory
  return rest
}