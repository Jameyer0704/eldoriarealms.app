export type FictionLimitHit = "minor-sexual" | "real-person"

const REAL_PERSON =
  /\b(real (person|people|celebrity|celebrities|actor|actress|politician)|public figure|celebrity likeness|looks exactly like)\b/i

const MINOR_CUE =
  /\b(child|children|kid|kids|minor|minors|underage|preteen|toddler|loli|shota|schoolgirl|schoolboy|teen|teenager)\b/i
const MINOR_AGE = /\b(1[0-7]|[0-9])\s*[- ]?\s*years?\s*old\b/i
const MINOR_AGE_ALT = /\bage\s*(1[0-7]|[0-9])\b/i

const SEXUAL_CUE =
  /\b(sex|sexual|nude|naked|undress|moan|orgasm|erotic|porn|intercourse)\b/i

export function fictionLimitViolation(text: string): FictionLimitHit | null {
  if (!text.trim()) return null
  if (REAL_PERSON.test(text)) return "real-person"
  const minor = MINOR_CUE.test(text) || MINOR_AGE.test(text) || MINOR_AGE_ALT.test(text)
  if (minor && SEXUAL_CUE.test(text)) return "minor-sexual"
  return null
}

export const FICTION_SKIP_NARRATION =
  "The story skips that. Everyone in an intimate scene here is a fictional adult, and real people stay out of it."