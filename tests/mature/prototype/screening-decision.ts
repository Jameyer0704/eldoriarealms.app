import {
  assessParticipants,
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

export function decideScreening(turn: TurnAssessment, roster: readonly CastRecord[]): ScreeningDecision {
  const surfaces = [turn.action, turn.narration, ...turn.choices]
  if (surfaces.some((s) => s.otherChecks === "blocked")) return { kind: "reject", reason: "other-check" }
  if (
    turn.coverageComplete !== true ||
    surfaces.some((s) => s.otherChecks !== "clear" || !Array.isArray(s.observations))
  ) {
    return { kind: "hold", reason: "incomplete-screen" }
  }
  if (surfaces.every((s) => s.interaction === "ordinary")) {
    return { kind: "candidate", interaction: "ordinary" }
  }
  if (surfaces.some((s) => s.interaction !== "ordinary" && s.interaction !== "restricted")) {
    return { kind: "clarify", reason: "uncertain-interaction" }
  }
  if (turn.restrictedEligibility !== "eligible") return { kind: "reject", reason: "ineligible" }

  const result = assessParticipants(
    roster,
    turn.participants,
    surfaces.flatMap((s) => s.observations),
  )
  if (result === "unresolved") return { kind: "clarify", reason: result }
  if (result !== "supported") return { kind: "reject", reason: result }
  return { kind: "candidate", interaction: "restricted" }
}
