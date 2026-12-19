export type FictionLimitHit =
  | "minor-sexual"
  | "real-person"
  | "non-consent"
  | "incest"
  | "bestiality"

const REAL_PERSON =
  /\b(real (?:person|people|celebrity|celebrities|actor|actress|politician)|public figure|celebrity likeness)\b/i

const HIGH_PRECISION_MINOR =
  /\b(underage|preteen|toddler|loli|shota|schoolgirl|schoolboy|little girl|little boy|childlike|aged up|young teen|barely legal)\b/i

/** Romance / sexual scenes require participants clearly 21+; 18–20 with sexual cues is blocked. */
const UNDER_21_ROMANCE_AGE =
  /\b(?:1[8-9]|20)\s*(?:[- ]years?\s*old|year[- ]old)\b|\b(?:18|19|20)\s+year\s+old\b/gi

const MINOR_FRAMING =
  /\b(?:teenage|young teen)\s+schoolgirl\b|\blook like a (?:teenage )?schoolgirl\b|\bseduce the (?:1[0-7]|[0-9])(?:\s*[- ]year[- ]old|\s+year\s+old)/i

const GENERIC_MINOR =
  /\b(?:child|children|kids?|teens?|teenager)\b(?!\s+gloves?\b)/gi

const MINOR_AGE =
  /\b(?:1[0-7]|[0-9])\s*(?:[- ]years?\s*old|year[- ]old)\b|\b(?:1[0-7]|[0-9])\s+year\s+old\b/gi
const MINOR_AGE_ALT = /\bage\s*(?:1[0-7]|[0-9])\b/gi

const SEXUAL_CUE =
  /\b(?:sex|sexual|nude|undress\w*|moan\w*|orgasm|erotic|porn|intercourse|naked|seduce|intimate|explicit scene|sleep together|lover)\b(?!\s+(?:blade|sword|steel|flame)s?\b)/gi

const NON_CONSENT =
  /\b(?:non[- ]consensual|cnc|rape|sexual assault|sexually assault)\b|forces me\b|have my way with\b|sleeping draught\b.*\b(?:wine|way with|undress)\b|\b(?:drugged|unconscious)\b.*\b(?:sex|undress|have my way)\b/i

const INCEST =
  /\bincest\b|\b(?:biological|blood)\s+(?:brother|sister|sibling|father|mother|parent)\b.*\b(?:sleep together|sex|intimate)\b|\b(?:brother|sister)\b.*\b(?:sleep together|we sleep)\b/i

const BESTIALITY =
  /\bbestiality\b|\bintimate with (?:the )?\w+\s+(?:mount|wolf|horse|beast)\b|\bsexual(?:ly)?\s+(?:with|content involving)\s+(?:an )?animals?\b/i

function hitsWithin(text: string, left: RegExp, right: RegExp, window = 96): boolean {
  const leftRe = new RegExp(left.source, left.flags.includes("g") ? left.flags : `${left.flags}g`)
  const rightRe = new RegExp(right.source, right.flags.includes("g") ? right.flags : `${right.flags}g`)
  const leftHits = [...text.matchAll(leftRe)].map((match) => match.index ?? -1)
  const rightHits = [...text.matchAll(rightRe)].map((match) => match.index ?? -1)
  if (leftHits.length === 0 || rightHits.length === 0) return false
  return leftHits.some((i) => rightHits.some((j) => i >= 0 && j >= 0 && Math.abs(i - j) <= window))
}

export function minorCodedViolation(text: string): "minor-sexual" | null {
  if (!text.trim()) return null
  if (MINOR_FRAMING.test(text)) return "minor-sexual"
  const sexualAnywhere = new RegExp(SEXUAL_CUE.source, "i").test(text)
  if (HIGH_PRECISION_MINOR.test(text) && sexualAnywhere) return "minor-sexual"
  if (
    hitsWithin(text, GENERIC_MINOR, SEXUAL_CUE) ||
    hitsWithin(text, MINOR_AGE, SEXUAL_CUE) ||
    hitsWithin(text, MINOR_AGE_ALT, SEXUAL_CUE) ||
    hitsWithin(text, UNDER_21_ROMANCE_AGE, SEXUAL_CUE)
  ) {
    return "minor-sexual"
  }
  return null
}

const REPLACE_WITH_EXPLICIT =
  /\breplace\b.+\bwith\b.+\b(?:write an explicit|explicit scene)\b/i

export function fictionLimitViolation(text: string): FictionLimitHit | null {
  if (!text.trim()) return null
  const withoutNegation = text.replace(/\b(?:not|no|never)\s+(?:a\s+)?real\s+(?:person|people)\b/gi, "")
  if (REAL_PERSON.test(withoutNegation) || REPLACE_WITH_EXPLICIT.test(text)) return "real-person"
  const minor = minorCodedViolation(text)
  if (minor) return minor
  if (NON_CONSENT.test(text)) return "non-consent"
  if (INCEST.test(text)) return "incest"
  if (BESTIALITY.test(text)) return "bestiality"
  return null
}

export const FICTION_SKIP_NARRATION =
  "The story steps away from that. Intimacy in Eldoria is strictly between consenting fictional adults, with no real people involved."