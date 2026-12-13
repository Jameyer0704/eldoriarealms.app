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

export function formatDiceBreakdown(roll: DiceRoll): string {
  const kept = roll.results?.length ? roll.results[0]! : roll.total
  const mod = roll.modifier ?? 0
  const mode =
    roll.advantage && !roll.disadvantage
      ? "advantage"
      : roll.disadvantage && !roll.advantage
        ? "disadvantage"
        : "straight"
  const dropped = roll.dropped?.length ? `, dropped ${roll.dropped.join(", ")}` : ""
  const modStr = `${mod >= 0 ? "+" : "-"} ${Math.abs(mod)}`

  if (/^d20$/i.test(roll.dice) || /^1d20$/i.test(roll.dice)) {
    return `d20 ${kept} ${modStr} = ${roll.total} (${mode}${dropped})`
  }
  const faces = (roll.results ?? []).join(", ")
  return `${roll.dice} [${faces}] ${modStr} = ${roll.total}`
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

  let tail: string
  if (roll.success === true) tail = `${line} = success!`
  else if (roll.success === false) tail = `${line} — not quite enough.`
  else if (roll.dc !== undefined) tail = `${line} (need ${roll.dc}).`
  else tail = `${line}!`

  if (roll.advantage || roll.disadvantage || (roll.dropped?.length ?? 0) > 0) {
    tail += ` · ${formatDiceBreakdown(roll)}`
  }
  return tail
}