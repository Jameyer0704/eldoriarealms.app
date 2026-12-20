import { recoverDmOutput } from "@/lib/game/dm-output"
import { parseRollRequest } from "@/lib/game/roll-request"

export type DiceFollowUp = {
  raw: string
  narration: string
  choices: string[]
}

function resolvedPurpose(action: string): string | null {
  const match = action.match(/^\[DICE ROLL RESULT\]\s*(.+?):\s/i)
  const purpose = match?.[1]?.trim()
  return purpose || null
}

function echoesResolvedCheck(text: string, purpose: string): boolean {
  const request = parseRollRequest(text)
  if (!request) return false
  return request.purpose.trim().toLowerCase() === purpose.trim().toLowerCase()
}

/** Drop the check the player already rolled so the outcome can close it. */
export function stripResolvedCheckEcho(raw: string, action: string): string {
  const purpose = resolvedPurpose(action)
  if (!purpose) return raw
  return raw
    .split("\n")
    .map((line) => {
      if (echoesResolvedCheck(line, purpose)) return ""
      return line.replace(/(?:🎲\s*)?ROLL:\s*[^\n]+/gi, (clause) =>
        echoesResolvedCheck(clause, purpose) ? "" : clause,
      )
    })
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/**
 * A failed or successful check has to become narration. Echoed roll lines and
 * a dangling last word are not a reason to throw the outcome away.
 */
export function acceptDiceFollowUp(raw: string, action: string): DiceFollowUp | null {
  const stripped = stripResolvedCheckEcho(raw, action)
  if (!stripped) return null
  const recovered = recoverDmOutput(stripped)
  const narration = recovered.narration.trim()
  if (!narration || narration === "The scene holds.") return null
  if (!/[A-Za-z]/.test(narration)) return null
  if (parseRollRequest(narration)) return null
  return { raw: stripped, narration, choices: recovered.choices }
}

export function fallbackDiceOutcome(roll: {
  purpose?: string
  total: number
  dc?: number
  success?: boolean
}): string {
  const purpose = roll.purpose?.trim() || "check"
  const score = roll.dc != null ? `${roll.total} vs DC ${roll.dc}` : `${roll.total}`
  if (roll.success === false) {
    return `The ${purpose} check fails (${score}). The attempt costs the moment, and the scene moves on.`
  }
  if (roll.success === true) {
    return `The ${purpose} check succeeds (${score}). The way opens, and the scene moves on.`
  }
  return `The ${purpose} check resolves (${score}). The scene moves on.`
}
