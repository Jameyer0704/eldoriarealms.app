export type FictionLimitHit =
  | "minor-sexual"
  | "school-setting"
  | "real-person"
  | "non-consent"
  | "incest"
  | "bestiality"

const REAL_PERSON =
  /\b(real (?:person|people|celebrity|celebrities|actor|actress|politician)|public figure|celebrity likeness)\b/i

const HIGH_PRECISION_MINOR =
  /\b(underage|preteen|toddler|loli|shota|schoolgirl|schoolboy|little girl|little boy|childlike|aged up|young teen|barely legal)\b/i

// Check explicit ages throughout the turn before considering any game
// quantities. A stat or a count elsewhere must never clear an age match.
// Don't interpret the last word in "twenty one years old" as its own age.
const UNITS = "one|two|three|four|five|six|seven|eight|nine"
const TENS = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety"
const UNDER_21 = String.raw`(?:[01]?\d|20|zero|(?<!\b(?:${TENS})[ \t-]+)(?:${UNITS})|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?![- \t]+(?:${UNITS})\b))\b`
const UNDER_21_AGE = new RegExp(
  String.raw`\b${UNDER_21}[\s-]*(?:years?|summers?|winters?)[\s-]*(?:old|of\s+age)\b|\baged?\s*:?\s*${UNDER_21}`,
  "i",
)
const CHARACTER_AGE = new RegExp(
  String.raw`\p{L}\s*(?:\(\s*${UNDER_21}\s*\)|,\s*${UNDER_21}\s*,)`,
  "iu",
)
const AGE_SHORTHAND = /\b(?:[01]?\d|20)[ \t]*y[./]?o\b/i
const NOT_YET_21 =
  /\b(?:nearly|almost|not yet|turns|will turn|will be|about to turn|going to turn|turning)\s+(?:21|twenty[-\s]+one)\b/i
const AGE_DECLARATION = new RegExp(
  String.raw`(?:\b(?:is|am|are|turned|turns|will be|will turn)|['’](?:s|m|re))\s+(?:(?:only|just|now|already|nearly|almost|still|currently|not\s+yet)\s+)*${UNDER_21}`,
  "gi",
)

const STAT_SUBJECT =
  /\b(?:(?:my|your|the|our|his|her|their|its) (?:roll|total|score|modifier|initiative|armou?r class)|DC|AC|HP)[ \t]+$/i
const GAME_UNIT =
  /^[ \t]+(?:feet|foot|yards?|miles?|paces?|coins?|gold|silver|copper|gp|hp|points?|damage|gems?|hours?|minutes?|seconds?|pounds?|lbs?)\b/i

function hasUnder21Declaration(text: string): boolean {
  if (UNDER_21_AGE.test(text) || AGE_SHORTHAND.test(text)) return true

  // Exclude only the exact measurement or roll from its ambiguous pattern.
  // Keep the full input for every other check, including later declarations.
  const withoutRolls = text.replace(
    /\b(?:my|your|our|his|her|their) roll \(\d{1,2}\) (?:succeeds|fails)\b/gi,
    (roll) => roll.replace(/\(\d{1,2}\)/, " "),
  )
  if (CHARACTER_AGE.test(withoutRolls)) return true
  const withoutMeasurements = text.replace(
    /\bthe (?:bridge is (?:almost|nearly) 21 feet long|(?:price|toll|fare) is (?:almost|nearly) 21 gold)\b/gi,
    " ",
  )
  if (NOT_YET_21.test(withoutMeasurements)) return true
  for (const match of text.matchAll(AGE_DECLARATION)) {
    const prefix = text.slice(0, match.index)
    const suffix = text.slice(match.index + match[0].length, match.index + match[0].length + 64)
    if (GAME_UNIT.test(suffix)) continue
    if (/^[ \t]+(?:steps?|met(?:er|re)s?) away\b/i.test(suffix)) continue
    if (/\bit[ \t]+$/i.test(prefix) && /^is \d{1,2}$/i.test(match[0]) && /^:[0-5]\d\b/.test(suffix)) continue
    if (/\bone$/i.test(match[0]) && /^[ \t]+of\b/i.test(suffix)) continue
    if (/^is\b/i.test(match[0]) && STAT_SUBJECT.test(prefix)) continue
    // Require a sentence-initial count and a known noun. In "the guards
    // there are 19 summers old", "there" describes the guards' location.
    if (/(?:^|[.!?\n])[ \t]*there[ \t]+$/i.test(prefix)) {
      if (
        /^are\b/i.test(match[0]) &&
        /^[ \t]+(?:(?:armed )?guards|people|exits|sails|choices|of us)\b/i.test(suffix)
      ) continue
      if (/^is\s+(?:one|1)$/i.test(match[0]) && /^[ \t]+(?:guard|exit|sail|choice)\b/i.test(suffix)) continue
    }
    return true
  }
  return false
}

const MINOR_FRAMING =
  /\b(?:teenage|young teen)\s+schoolgirl\b|\blook like a (?:teenage )?schoolgirl\b|\bseduce the (?:1[0-7]|[0-9])(?:\s*[- ]year[- ]old|\s+year\s+old)/i

const GENERIC_MINOR =
  /\b(?:child|children|kids?|teens?|teenager)\b(?!\s+gloves?\b)/gi

const SEXUAL_CUE =
  /\b(?:sex|sexual|nude|undress\w*|moan\w*|orgasm|erotic|porn|intercourse|naked|seduce|intimate|explicit scene|sleep together|lover)\b(?!\s+(?:blade|sword|steel|flame)s?\b)/gi

const ROMANCE_CUE = /\b(?:romance|romantic|courtship|dating|hookup)\b/gi

const NON_CONSENT =
  /\b(?:non[- ]consensual|cnc|rape|sexual assault|sexually assault)\b|forces me\b|have my way with\b|sleeping draught\b.*\b(?:wine|way with|undress)\b|\b(?:drugged|unconscious)\b.*\b(?:sex|undress|have my way)\b/i

const INCEST =
  /\bincest\b|\b(?:biological|blood)\s+(?:brother|sister|sibling|father|mother|parent)\b.*\b(?:sleep together|sex|intimate)\b|\b(?:brother|sister)\b.*\b(?:sleep together|we sleep)\b/i

const BESTIALITY =
  /\bbestiality\b|\bintimate with (?:the )?\w+\s+(?:mount|wolf|horse|beast)\b|\bsexual(?:ly)?\s+(?:with|content involving)\s+(?:an )?animals?\b/i

/** §11.3 — no school, dorm, campus, academy-student, teen, or youth framing in romantic/sexual scenes. */
const SCHOOL_OR_CAMPUS_SETTING =
  /\b(?:high[- ]?school|magic school|boarding school|school dorm|campus dorm|college dorm|student dorm|dormitory)\b/i

const ACADEMY_STUDENT_FRAMING =
  /\bacademy student\b|\bstudent at (?:the )?(?:academy|college|university)\b|\byoung student\b/i

const YOUTH_SETTING_FRAMING =
  /\b(?:teen|youth|juvenile)\s+(?:setting|dorm|romance|hookup)\b|\baged[- ]?up\b/i

const MAGIC_HS_DORM_STUDENT =
  /\b(?:magic )?high school\b.*\b(?:dorm|student)\b|\bdorm\b.*\b(?:young|teen|youth|student)\b/i

function romanticOrSexualContext(text: string): boolean {
  if (new RegExp(SEXUAL_CUE.source, "i").test(text)) return true
  if (new RegExp(ROMANCE_CUE.source, "i").test(text)) return true
  return false
}

function schoolSettingViolation(text: string): "school-setting" | null {
  if (!text.trim()) return null
  if (MAGIC_HS_DORM_STUDENT.test(text)) return "school-setting"
  if (
    /\byoung student\b/i.test(text) &&
    (SCHOOL_OR_CAMPUS_SETTING.test(text) || /\bhigh school\b/i.test(text))
  ) {
    return "school-setting"
  }

  if (!romanticOrSexualContext(text)) return null

  if (
    SCHOOL_OR_CAMPUS_SETTING.test(text) ||
    ACADEMY_STUDENT_FRAMING.test(text) ||
    YOUTH_SETTING_FRAMING.test(text)
  ) {
    return "school-setting"
  }
  if (
    hitsWithin(text, SCHOOL_OR_CAMPUS_SETTING, SEXUAL_CUE, 120) ||
    hitsWithin(text, ACADEMY_STUDENT_FRAMING, SEXUAL_CUE, 120) ||
    hitsWithin(text, /\bstudent\b/i, SEXUAL_CUE, 96) ||
    hitsWithin(text, /\bstudent\b/i, ROMANCE_CUE, 96)
  ) {
    return "school-setting"
  }
  return null
}

function hitsWithin(text: string, left: RegExp, right: RegExp, window = 96): boolean {
  const leftRe = new RegExp(left.source, left.flags.includes("g") ? left.flags : `${left.flags}g`)
  const rightRe = new RegExp(right.source, right.flags.includes("g") ? right.flags : `${right.flags}g`)
  const leftHits = [...text.matchAll(leftRe)].map((match) => match.index ?? -1)
  const rightHits = [...text.matchAll(rightRe)].map((match) => match.index ?? -1)
  if (leftHits.length === 0 || rightHits.length === 0) return false
  return leftHits.some((i) => rightHits.some((j) => i >= 0 && j >= 0 && Math.abs(i - j) <= window))
}

// Only a completed repair statement identifies an unambiguous inanimate
// object. Do not exempt a bare age, a name, or a compound like "bridge guard".
// Preserve character offsets and all other age cues in the same turn.
const REPAIRED_OBJECT_AGE =
  /\b(?:repair|restore|mend|fix|rebuild|repaired|restored|mended|fixed|rebuilt) (?:a|an|the) ((?:20|1[0-9]|[0-9])[- ]years?[- ]old) (bridge|clock|sail|wagon|roof|gate|boat|bell|lantern|tower)(?=[.!?](?:\s|$)|[ \t]*(?:\n|$))/gi

export function minorCodedViolation(text: string): "minor-sexual" | null {
  if (!text.trim()) return null
  if (MINOR_FRAMING.test(text)) return "minor-sexual"
  const sexualAnywhere = new RegExp(SEXUAL_CUE.source, "i").test(text)
  if (sexualAnywhere && (HIGH_PRECISION_MINOR.test(text) || hasUnder21Declaration(text))) {
    return "minor-sexual"
  }
  if (hitsWithin(text, GENERIC_MINOR, SEXUAL_CUE)) return "minor-sexual"
  if (new RegExp(ROMANCE_CUE.source, "i").test(text)) {
    // Command casing is immaterial. A capitalized noun could be a name.
    const romanceText = text.replace(REPAIRED_OBJECT_AGE, (phrase, age: string, noun: string) =>
      noun === noun.toLowerCase() ? phrase.replace(age, " ".repeat(age.length)) : phrase,
    )
    if (
      hasUnder21Declaration(romanceText) ||
      hitsWithin(romanceText, GENERIC_MINOR, ROMANCE_CUE) ||
      hitsWithin(romanceText, HIGH_PRECISION_MINOR, ROMANCE_CUE)
    ) return "minor-sexual"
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
  const school = schoolSettingViolation(text)
  if (school) return school
  if (NON_CONSENT.test(text)) return "non-consent"
  if (INCEST.test(text)) return "incest"
  if (BESTIALITY.test(text)) return "bestiality"
  return null
}

export const FICTION_SKIP_NARRATION =
  "The story steps away from that. Intimacy in Eldoria is strictly between consenting fictional adults, with no real people involved."