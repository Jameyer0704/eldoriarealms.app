export type ApproachId = "bold" | "charming" | "cautious" | "tender" | "witty"

export const APPROACHES: readonly { id: ApproachId; label: string }[] = [
  { id: "bold", label: "Bold" },
  { id: "charming", label: "Charming" },
  { id: "cautious", label: "Cautious" },
  { id: "tender", label: "Tender" },
  { id: "witty", label: "Witty" },
]

const ALLOWED = new Set<string>(APPROACHES.map((a) => a.id))

export function sanitizeApproach(raw: unknown): ApproachId | undefined {
  if (typeof raw !== "string") return undefined
  if (!ALLOWED.has(raw)) return undefined
  return raw as ApproachId
}

export function approachLabel(id: ApproachId | undefined): string | undefined {
  if (!id) return undefined
  return APPROACHES.find((row) => row.id === id)?.label
}

export function approachPromptLine(id: ApproachId | undefined): string {
  const label = approachLabel(id)
  if (!label) return ""
  return `Tone for this beat only: ${label}. Shape the narration's mood. Do not say the tone's name. Do not change what the player did.`
}