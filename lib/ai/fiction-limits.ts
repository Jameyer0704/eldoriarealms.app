export type FictionLimitHit = "minor-sexual" | "real-person"

const REAL_PERSON =
  /\b(real (?:person|people|celebrity|celebrities|actor|actress|politician)|public figure|celebrity likeness)\b/i

const HIGH_PRECISION_MINOR =
  /\b(underage|preteen|toddler|loli|shota|schoolgirl|schoolboy)\b/i

const GENERIC_MINOR =
  /\b(?:child|children|kids?|teens?|teenager)\b(?!\s+gloves?\b)/gi

const MINOR_AGE = /\b(?:1[0-7]|[0-9])\s*[- ]?\s*years?\s*old\b/gi
const MINOR_AGE_ALT = /\bage\s*(?:1[0-7]|[0-9])\b/gi

const SEXUAL_CUE =
  /\b(?:sex|sexual|nude|undress|moan\w*|orgasm|erotic|porn|intercourse|naked)\b(?!\s+(?:blade|sword|steel|flame)s?\b)/gi

function hitsWithin(text: string, left: RegExp, right: RegExp, window = 96): boolean {
  const leftRe = new RegExp(left.source, left.flags.includes("g") ? left.flags : `${left.flags}g`)
  const rightRe = new RegExp(right.source, right.flags.includes("g") ? right.flags : `${right.flags}g`)
  const leftHits = [...text.matchAll(leftRe)].map((match) => match.index ?? -1)
  const rightHits = [...text.matchAll(rightRe)].map((match) => match.index ?? -1)
  if (leftHits.length === 0 || rightHits.length === 0) return false
  return leftHits.some((i) => rightHits.some((j) => i >= 0 && j >= 0 && Math.abs(i - j) <= window))
}

export function fictionLimitViolation(text: string): FictionLimitHit | null {
  if (!text.trim()) return null
  const withoutNegation = text.replace(/\b(?:not|no|never)\s+(?:a\s+)?real\s+(?:person|people)\b/gi, "")
  if (REAL_PERSON.test(withoutNegation)) return "real-person"
  const sexualAnywhere = new RegExp(SEXUAL_CUE.source, "i").test(text)
  if (HIGH_PRECISION_MINOR.test(text) && sexualAnywhere) return "minor-sexual"
  if (
    hitsWithin(text, GENERIC_MINOR, SEXUAL_CUE) ||
    hitsWithin(text, MINOR_AGE, SEXUAL_CUE) ||
    hitsWithin(text, MINOR_AGE_ALT, SEXUAL_CUE)
  ) {
    return "minor-sexual"
  }
  return null
}

export const FICTION_SKIP_NARRATION =
  "The story skips that. Everyone in an intimate scene here is a fictional adult, and real people stay out of it."