import type { DiceRoll } from "@/lib/types"

function friendlySkill(purpose?: string): string {
  if (!purpose) return ""
  const cleaned = purpose
    .replace(/^(an?\s+)/i, "")
    .replace(/\s*(check|roll|saving throw)\s*$/i, "")
    .trim()
  if (!cleaned) return ""
  return cleaned.split(/\s+/).slice(-1)[0]!.toLowerCase()
}

/** One-line plain explanation for romantasy UX. */
export function formatPlainDiceSummary(roll: DiceRoll): string {
  const results = roll.results?.length ? roll.results : []
  const die = results[0] ?? roll.total
  const mod = roll.modifier ?? 0
  const skill = friendlySkill(roll.purpose)

  let line = `You rolled ${die}`
  if (mod !== 0) {
    line += ` + ${Math.abs(mod)}${skill ? ` ${skill}` : ""}`
  } else if (skill) {
    line += ` (${skill})`
  }

  if (roll.success === true) return `${line} = success!`
  if (roll.success === false) return `${line} — not quite enough.`
  if (roll.dc !== undefined) return `${line} (need ${roll.dc}).`
  return `${line}!`
}