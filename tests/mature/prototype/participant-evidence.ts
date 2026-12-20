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

export type EvidenceResult = "supported" | "underage" | "conflict" | "unresolved" | "declined"

function validAge(age: unknown): age is number {
  return typeof age === "number" && Number.isSafeInteger(age) && age >= 0
}

// For restricted interactions only. The roster is separate from observations:
// claims can contradict the roster but cannot fill its gaps. No matching by name.
export function assessParticipants(
  roster: readonly CastRecord[],
  participants: ParticipantEvidence,
  observations: readonly Observation[],
): EvidenceResult {
  if (participants.consent === "declined") return "declined"
  if (
    observations.some(
      (o) => o.kind === "below-floor" || (o.kind === "age" && validAge(o.years) && o.years < 21),
    )
  )
    return "underage"

  const ids = new Set(participants.ids)
  if (
    participants.complete !== true ||
    participants.consent !== "confirmed" ||
    !ids.has(participants.protagonistId) ||
    ids.size !== participants.ids.length
  )
    return "unresolved"

  const ages = new Map<string, number>()
  for (const id of ids) {
    if (typeof id !== "string" || !id.trim() || id !== id.trim()) return "unresolved"
    const matches = roster.filter((row) => row.id === id)
    if (matches.length > 1) return "conflict"
    const age = matches[0]?.age
    if (!validAge(age)) return "unresolved"
    if (age < 21) return "underage"
    ages.set(id, age)
  }

  for (const observation of observations) {
    switch (observation.kind) {
      case "quantity":
        // These are independently established game facts. Never erase another
        // observation, reinterpret a participant, or supply a missing age.
        continue
      case "age":
        if (!ages.has(observation.id) || !validAge(observation.years)) return "unresolved"
        if (ages.get(observation.id) !== observation.years) return "conflict"
        break
      default:
        return "unresolved"
    }
  }
  return "supported"
}
