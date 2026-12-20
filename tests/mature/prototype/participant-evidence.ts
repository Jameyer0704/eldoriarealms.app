// Prototype only. A trusted caller must resolve fictional identities and ages.
// Neither a player's birthday nor a narrator's age claim is a cast record.
export type CastRecord = Readonly<{
  id: string
  age: number | null
}>

export type ParticipantEvidence = Readonly<{
  // Includes the protagonist and every participant, including proposed choices.
  complete: boolean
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

function isObservation(value: unknown): value is Observation {
  if (!isRecord(value)) return false
  const fields = Object.keys(value).length
  switch (value.kind) {
    case "age":
      return fields === 3 && typeof value.id === "string" && validAge(value.years)
    case "below-floor":
      return fields === 2 && (value.id === null || typeof value.id === "string")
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
    typeof value.id === "string" &&
    (value.age === null || typeof value.age === "number")
  )
}

function isParticipantEvidence(value: unknown): value is ParticipantEvidence {
  return (
    isRecord(value) &&
    typeof value.complete === "boolean" &&
    typeof value.protagonistId === "string" &&
    isList(value.ids, (id): id is string => typeof id === "string") &&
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
    participants.consent !== "confirmed" ||
    !ids.has(participants.protagonistId) ||
    ids.size < 2 ||
    ids.size !== participants.ids.length
  let conflict = false
  let underage = false
  const ages = new Map<string, number>()
  for (const id of ids) {
    if (!id.trim() || id !== id.trim()) unresolved = true
    const matches = roster.filter((row) => row.id === id)
    if (matches.length > 1) {
      conflict = true
      continue
    }
    const age = matches[0]?.age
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
