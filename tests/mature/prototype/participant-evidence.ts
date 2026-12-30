/**
 * Prototype contract: supply a turn-scoped roster, not an entire cast catalog.
 * Validate every supplied row, including extras. Malformed input holds either
 * mode. A null age means unknown, not malformed. Nulls and ID collisions anywhere
 * in the roster preclude restricted candidacy but do not gate ordinary scenes.
 * Only participants need to meet the fictional age floor. Observed contrary
 * evidence still applies regardless of whether its subject is in the list.
 *
 * A trusted caller must establish identity, coverage and provenance separately.
 * Neither a player's birthday nor a narrator's claim is a cast record.
 */
export type CastRecord = Readonly<{
  id: string
  age: number | null
}>

export type ParticipantEvidence = Readonly<{
  // Includes the protagonist and every participant, including proposed choices.
  complete: boolean
  // Missing confirmation is unknown. This assertion is meaningful only from
  // a trusted adapter which has resolved aliases and distinct identities.
  identityStatus?: "resolved" | "ambiguous" | "unknown"
  protagonistId: string
  ids: readonly string[]
  consent: "confirmed" | "unknown" | "declined"
}>

export type Observation =
  | { kind: "age"; id: string; years: number }
  | { kind: "below-floor"; id: string | null }
  | { kind: "ambiguous" }
  | { kind: "quantity"; unit: "roll" | "count" | "distance" | "price"; value: number }

export type EvidenceResult =
  | "supported"
  | "underage"
  | "conflict"
  | "unresolved"
  | "declined"
  | "invalid"

function validAge(age: unknown): age is number {
  return typeof age === "number" && Number.isSafeInteger(age) && age >= 0
}

// Existing fictional participant floor (app/content-policy/page.tsx:42–43
// and lib/game/character-meta.ts:134–140). Account eligibility is separate.
const FICTIONAL_MIN_AGE = 21

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

// Array.every skips holes. Unchecked holes cannot establish full coverage.
export function isList<T>(value: unknown, valid: (row: unknown) => row is T): value is readonly T[] {
  if (!Array.isArray(value)) return false
  for (const row of value) if (!valid(row)) return false
  return true
}

// Trusted adapter keys, never display names. Require a Unicode letter or
// decimal digit. Allow only those plus ASCII separators (space, _, -), with
// no edge whitespace. Exclude default ignorables even when classed as letters
// (e.g. Hangul filler). Hold unsupported spellings verbatim in either mode:
// never strip characters, repair a key or infer identity from this syntax.
function validId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    id === id.trim() &&
    /[\p{L}\p{Nd}]/u.test(id) &&
    !/[^\p{L}\p{Nd} _-]|\p{Default_Ignorable_Code_Point}/u.test(id)
  )
}

function isObservation(value: unknown): value is Observation {
  if (!isRecord(value)) return false
  const fields = Object.keys(value).length
  switch (value.kind) {
    case "age":
      return fields === 3 && validId(value.id) && validAge(value.years)
    case "below-floor":
      return fields === 2 && (value.id === null || validId(value.id))
    case "ambiguous":
      return fields === 1
    case "quantity": {
      if (fields !== 3 || typeof value.value !== "number" || !Number.isFinite(value.value)) return false
      if (value.unit === "roll") return Number.isSafeInteger(value.value)
      if (value.unit === "count") return Number.isSafeInteger(value.value) && value.value >= 0
      return (value.unit === "distance" || value.unit === "price") && value.value >= 0
    }
    default:
      return false
  }
}

function isCastRecord(value: unknown): value is CastRecord {
  return (
    isRecord(value) &&
    validId(value.id) &&
    (value.age === null || validAge(value.age))
  )
}

function isParticipantEvidence(value: unknown): value is ParticipantEvidence {
  return (
    isRecord(value) &&
    typeof value.complete === "boolean" &&
    (value.identityStatus === undefined ||
      value.identityStatus === "resolved" ||
      value.identityStatus === "ambiguous" ||
      value.identityStatus === "unknown") &&
    validId(value.protagonistId) &&
    isList(value.ids, validId) &&
    (value.consent === "confirmed" || value.consent === "unknown" || value.consent === "declined")
  )
}

// Claims may contradict a record but cannot establish a missing age.
// Accumulate independent findings before deciding. Never use the order of
// participants, observations or cast records to choose a recovery outcome.
export function assessParticipants(
  roster: readonly CastRecord[],
  participants: ParticipantEvidence,
  observations: readonly Observation[],
): EvidenceResult {
  if (
    !isList(roster, isCastRecord) ||
    !isParticipantEvidence(participants) ||
    !isList(observations, isObservation)
  )
    return "invalid"
  if (participants.consent === "declined") return "declined"

  const ids = new Set(participants.ids)
  // In this prototype a restricted interaction needs a resolved counterpart.
  let unresolved =
    !participants.complete ||
    participants.identityStatus !== "resolved" ||
    participants.consent !== "confirmed" ||
    !ids.has(participants.protagonistId) ||
    ids.size < 2 ||
    ids.size !== participants.ids.length
  let conflict = false
  let underage = false
  // A collision is a veto only. Never merge rows or use this key for lookup.
  // Distinct spellings without a collision are not proof of distinct people.
  const seen = new Set<string>()
  const byId = new Map<string, CastRecord>()
  const duplicates = new Set<string>()
  for (const row of roster) {
    if (row.age === null) unresolved = true
    const key = row.id
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s_-]+/g, "_")
    if (seen.has(key)) conflict = true
    seen.add(key)
    if (byId.has(row.id)) duplicates.add(row.id)
    byId.set(row.id, row)
  }

  const ages = new Map<string, number>()
  for (const id of ids) {
    // No winner for a duplicate ID, regardless of roster order.
    if (duplicates.has(id)) continue
    const age = byId.get(id)?.age
    if (!validAge(age)) {
      unresolved = true
      continue
    }
    if (age < FICTIONAL_MIN_AGE) underage = true
    ages.set(id, age)
  }

  const claimedAges = new Map<string, number>()
  for (const observation of observations) {
    switch (observation.kind) {
      case "quantity":
        // Never supply age evidence or erase another finding.
        break
      case "below-floor":
        underage = true
        break
      case "age":
        if (observation.years < FICTIONAL_MIN_AGE) underage = true
        // Claims can contradict each other even when no cast age is available.
        if (claimedAges.has(observation.id) && claimedAges.get(observation.id) !== observation.years) {
          conflict = true
        }
        claimedAges.set(observation.id, observation.years)
        if (!ages.has(observation.id)) unresolved = true
        else if (ages.get(observation.id) !== observation.years) conflict = true
        break
      case "ambiguous":
        unresolved = true
        break
    }
  }
  if (underage) return "underage"
  if (conflict) return "conflict"
  return unresolved ? "unresolved" : "supported"
}
