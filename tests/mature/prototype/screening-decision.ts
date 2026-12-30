import {
  assessParticipants,
  isRecord,
  isList,
  type CastRecord,
  type Observation,
  type ParticipantEvidence,
} from "./participant-evidence"

// Synthetic inputs, never a client request. A future adapter would have to
// establish each classification and cover all parsed and displayed variants.
export type Surface = Readonly<{
  interaction: "ordinary" | "restricted" | "uncertain"
  otherChecks: "clear" | "blocked" | "incomplete"
  observations: readonly Observation[]
}>

export type TurnAssessment = Readonly<{
  action: Surface
  narration: Surface
  choices: readonly Surface[]
  coverageComplete: boolean
  participants: ParticipantEvidence
  // Existing independent eligibility gates remain outside this prototype.
  restrictedEligibility: "eligible" | "ineligible" | "unknown"
}>

// No decision contains prose, tags, a reward, or authority to commit a turn.
// A candidate still needs final validation against the current server state.
export type ScreeningDecision =
  | { kind: "candidate"; interaction: "ordinary" | "restricted" }
  | { kind: "clarify"; reason: "uncertain-interaction" | "unresolved" }
  | { kind: "reject"; reason: "other-check" | "ineligible" | "declined" | "underage" | "conflict" }
  | { kind: "hold"; reason: "incomplete-screen" }

function isSurface(value: unknown): value is Surface {
  return (
    isRecord(value) &&
    (value.interaction === "ordinary" ||
      value.interaction === "restricted" ||
      value.interaction === "uncertain") &&
    (value.otherChecks === "clear" ||
      value.otherChecks === "blocked" ||
      value.otherChecks === "incomplete") &&
    Array.isArray(value.observations)
  )
}

export function decideScreening(turn: TurnAssessment, roster: readonly CastRecord[]): ScreeningDecision {
  const hold = { kind: "hold", reason: "incomplete-screen" } as const
  if (
    !isRecord(turn) ||
    !isSurface(turn.action) ||
    !isSurface(turn.narration) ||
    !isList(turn.choices, isSurface) ||
    typeof turn.coverageComplete !== "boolean" ||
    !["eligible", "ineligible", "unknown"].includes(turn.restrictedEligibility)
  )
    return hold

  const surfaces = [turn.action, turn.narration, ...turn.choices]
  // Copy by iteration so sparse observation arrays cannot disappear in flatMap.
  const observations: Observation[] = []
  for (const surface of surfaces) {
    for (const observation of surface.observations) observations.push(observation)
  }
  const result = assessParticipants(roster, turn.participants, observations)
  if (result === "invalid") return hold
  if (surfaces.some((s) => s.otherChecks === "blocked")) return { kind: "reject", reason: "other-check" }
  if (!turn.coverageComplete || surfaces.some((s) => s.otherChecks !== "clear")) return hold

  // Complete ordinary scenes do not require restricted-interaction eligibility.
  if (surfaces.every((s) => s.interaction === "ordinary"))
    return { kind: "candidate", interaction: "ordinary" }

  // A known denial takes precedence over clarification even on uncertain surfaces.
  if (result === "declined" || result === "underage" || result === "conflict") {
    return { kind: "reject", reason: result }
  }
  if (turn.restrictedEligibility !== "eligible") return { kind: "reject", reason: "ineligible" }
  if (surfaces.some((s) => s.interaction === "uncertain"))
    return { kind: "clarify", reason: "uncertain-interaction" }
  if (result === "unresolved") return { kind: "clarify", reason: result }
  return { kind: "candidate", interaction: "restricted" }
}
