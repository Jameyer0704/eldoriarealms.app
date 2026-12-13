import type { StoryMemory } from "@/lib/game/story-memory"

export const PLAYER_NOTES_MAX = 2000

export function normalizePlayerNotes(input: unknown): string {
  if (typeof input !== "string") return ""
  const stripped = input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\p{Cc}/gu, (ch) => (ch === "\n" || ch === "\t" ? ch : ""))
  return stripped.trim().slice(0, PLAYER_NOTES_MAX)
}

export function parsePlayerNotes(raw: unknown): string | undefined {
  const notes = normalizePlayerNotes(raw)
  return notes.length > 0 ? notes : undefined
}

export function applyFreshPlayerNotes(
  memory: StoryMemory,
  notes: string | null | undefined,
): StoryMemory {
  const parsed = parsePlayerNotes(notes)
  if (parsed) return { ...memory, playerNotes: parsed }
  if (!memory.playerNotes) return memory
  const { playerNotes: _drop, ...rest } = memory
  return rest
}

export function omitPlayerNotesFromMemory(
  raw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw
  const next: Record<string, unknown> = { ...raw }
  delete next.playerNotes
  const lastTurn = next.lastTurn
  if (lastTurn && typeof lastTurn === "object" && !Array.isArray(lastTurn)) {
    const turn: Record<string, unknown> = { ...(lastTurn as Record<string, unknown>) }
    const nested = turn.memory
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const memory: Record<string, unknown> = { ...(nested as Record<string, unknown>) }
      delete memory.playerNotes
      turn.memory = memory
    }
    next.lastTurn = turn
  }
  return next
}