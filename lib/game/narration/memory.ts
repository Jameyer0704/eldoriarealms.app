export interface ContinuityTurn {
  role: "user" | "assistant"
  content: string
}

const MAX_SUMMARY_CHARS = 700

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, Math.max(0, max - 1)).trim()}…`
}

/** Deterministic continuity summary. No model call. */
export function summarizeOlderTurns(
  turns: readonly ContinuityTurn[],
  keepRecent = 4,
): { summary: string; recent: ContinuityTurn[] } {
  if (turns.length <= keepRecent) return { summary: "", recent: [...turns] }
  const older = turns.slice(0, Math.max(0, turns.length - keepRecent))
  const recent = turns.slice(-keepRecent)
  const lines = older.map((turn) => {
    const who = turn.role === "user" ? "Player" : "Narrator"
    return `${who}: ${clip(turn.content, 140)}`
  })
  const summary = clip(lines.join(" "), MAX_SUMMARY_CHARS)
  return { summary, recent }
}

export function continuityPromptBlock(summary: string): string {
  const trimmed = summary.trim()
  if (!trimmed) return ""
  return `## OLDER TURNS (summarized)\n${trimmed}`
}

export function compressChatHistory(
  turns: readonly ContinuityTurn[],
  keepRecent = 6,
): ContinuityTurn[] {
  const { summary, recent } = summarizeOlderTurns(turns, keepRecent)
  if (!summary) return [...recent]
  return [{ role: "assistant", content: `Earlier: ${summary}` }, ...recent]
}
