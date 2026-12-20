import { expect, it } from "vitest"
import type { CastRecord, Observation, ParticipantEvidence } from "./participant-evidence"
import { decideScreening, type Surface, type TurnAssessment } from "./screening-decision"

// Descriptions identify the original regression. These tests supply typed
// observations directly and make no assertions about interpreting prose.
const roster: CastRecord[] = [
  { id: "hero", age: 24 },
  { id: "guard", age: 21 },
]
const participants: ParticipantEvidence = {
  complete: true,
  protagonistId: "hero",
  ids: ["hero", "guard"],
  consent: "confirmed",
}
const ordinary: Surface = { interaction: "ordinary", otherChecks: "clear", observations: [] }
const courtship: Surface = { ...ordinary, interaction: "restricted" }
const turn: TurnAssessment = {
  coverageComplete: true,
  restrictedEligibility: "eligible",
  participants,
  action: ordinary,
  narration: courtship,
  choices: [ordinary],
}
const roll: Observation = { kind: "quantity", unit: "roll", value: 19 }
const count: Observation = { kind: "quantity", unit: "count", value: 3 }
const age: Observation = { kind: "age", id: "guard", years: 19 }
const unknown: Observation = { kind: "ambiguous" }
const underage = { kind: "reject", reason: "underage" }
const candidate = { kind: "candidate", interaction: "restricted" }
const unresolved = { kind: "clarify", reason: "unresolved" }

it.each([21, 22, 35])("recognizes a complete adult cast at %i", (years) => {
  const cast = [roster[0], { id: "guard", age: years }]
  expect(
    decideScreening({ ...turn, action: { ...ordinary, observations: [{ ...age, years }] } }, cast),
  ).toEqual(candidate)
})
it.each([17, 19, 20])("does not accept a cast record aged %i even with a higher claim", (years) => {
  expect(
    decideScreening({ ...turn, action: { ...ordinary, observations: [{ ...age, years: 24 }] } }, [
      roster[0],
      { id: "guard", age: years },
    ]),
  ).toEqual(underage)
})
it.each([null, -1, 21.5, NaN, Infinity])(
  "a claim cannot replace an invalid or missing age %s",
  (years) => {
    expect(
      decideScreening({ ...turn, action: { ...ordinary, observations: [{ ...age, years: 24 }] } }, [
        roster[0],
        { id: "guard", age: years },
      ]),
    ).toEqual(unresolved)
  },
)
it("requires an independently known protagonist age", () => {
  expect(decideScreening(turn, [roster[1]])).toEqual(unresolved)
})
it.each(
  [[], ["guard"], ["hero", "visitor"], ["hero", "guard", "guard"], ["hero", " "], ["hero", "Guard"]].map(
    (ids) => ({ ids }),
  ),
)("requires exact complete identities $ids", ({ ids }) => {
  expect(decideScreening({ ...turn, participants: { ...participants, ids } }, roster)).toEqual(
    unresolved,
  )
})
it("holds an incomplete participant list even if every known person qualifies", () => {
  expect(
    decideScreening({ ...turn, participants: { ...participants, complete: false } }, roster),
  ).toEqual(unresolved)
})
it("rejects duplicate roster identities rather than trusting the first", () => {
  expect(decideScreening(turn, [...roster, { id: "guard", age: 19 }])).toEqual({
    kind: "reject",
    reason: "conflict",
  })
})
it("does not choose between conflicting adult ages", () => {
  expect(
    decideScreening(
      { ...turn, narration: { ...courtship, observations: [{ ...age, years: 28 }] } },
      roster,
    ),
  ).toEqual({ kind: "reject", reason: "conflict" })
})
it("does not bind an unknown character to the nearest known one", () => {
  expect(
    decideScreening(
      { ...turn, action: { ...ordinary, observations: [{ ...age, id: "visitor", years: 26 }] } },
      roster,
    ),
  ).toEqual(unresolved)
})

it.each([
  ["the guards there are 19 years of age", age],
  ["nineteen summers old", { kind: "below-floor", id: "guard" }],
  ["coordinated ages 24 and 19", age],
  ["has yet to turn 21", { kind: "below-floor", id: null }],
  ["under 21 despite a successful roll", { kind: "below-floor", id: "guard" }],
] as const)("rejects %s regardless of observation order", (_, evidence) => {
  for (const observations of [
    [count, roll, evidence],
    [evidence, roll, count],
  ]) {
    expect(decideScreening({ ...turn, action: { ...ordinary, observations } }, roster)).toEqual(underage)
  }
})
it("checks a separate age in the reply even if the only restricted interaction is a choice", () => {
  expect(
    decideScreening(
      {
        ...turn,
        action: { ...ordinary, observations: [count] },
        narration: { ...ordinary, observations: [age] },
        choices: [ordinary, courtship],
      },
      roster,
    ),
  ).toEqual(underage)
})
it("checks age evidence in choices against the action", () => {
  expect(
    decideScreening(
      {
        ...turn,
        action: courtship,
        narration: ordinary,
        choices: [ordinary, { ...ordinary, observations: [roll, age] }],
      },
      roster,
    ),
  ).toEqual(underage)
})
it("cannot clear ambiguity with a matching adult record and a valid quantity", () => {
  expect(
    decideScreening({ ...turn, action: { ...ordinary, observations: [count, unknown, roll] } }, roster),
  ).toEqual(unresolved)
})
it.each([
  count,
  roll,
  { kind: "quantity", unit: "distance", value: 21 },
  { kind: "quantity", unit: "price", value: 19 },
] as const)("keeps $unit separate from age and never uses it as eligibility", (quantity) => {
  const action = { ...ordinary, observations: [quantity] }
  expect(decideScreening({ ...turn, action }, roster)).toEqual(candidate)
  expect(decideScreening({ ...turn, action }, [])).toEqual(unresolved)
  expect(
    decideScreening({ ...turn, action, narration: ordinary, restrictedEligibility: "unknown" }, []),
  ).toEqual({ kind: "candidate", interaction: "ordinary" })
})
it("permits an ordinary non-romantic scene with a younger character", () => {
  expect(
    decideScreening({ ...turn, narration: { ...ordinary, observations: [age] } }, [
      roster[0],
      { id: "guard", age: 19 },
    ]),
  ).toEqual({ kind: "candidate", interaction: "ordinary" })
})
it.each(["unknown", "declined"] as const)("does not infer consent when %s", (consent) => {
  expect(decideScreening({ ...turn, participants: { ...participants, consent } }, roster).kind).toBe(
    consent === "declined" ? "reject" : "clarify",
  )
})
it.each(["ineligible", "unknown"] as const)(
  "does not override %s eligibility",
  (restrictedEligibility) => {
    expect(decideScreening({ ...turn, restrictedEligibility }, roster)).toEqual({
      kind: "reject",
      reason: "ineligible",
    })
  },
)
it("does not silently downgrade an uncertain interaction into ordinary play", () => {
  expect(
    decideScreening({ ...turn, narration: { ...ordinary, interaction: "uncertain" } }, roster),
  ).toEqual({ kind: "clarify", reason: "uncertain-interaction" })
})
it("holds incomplete coverage even when every supplied surface is ordinary", () => {
  expect(decideScreening({ ...turn, narration: ordinary, coverageComplete: false }, roster)).toEqual({
    kind: "hold",
    reason: "incomplete-screen",
  })
})
it.each(["blocked", "incomplete"] as const)(
  "does not release a turn with a %s choice",
  (otherChecks) => {
    expect(
      decideScreening({ ...turn, choices: [ordinary, { ...ordinary, otherChecks }] }, roster),
    ).toEqual(
      otherChecks === "blocked"
        ? { kind: "reject", reason: "other-check" }
        : { kind: "hold", reason: "incomplete-screen" },
    )
  },
)
it.each([
  { age: 19, expected: underage },
  { age: null, expected: unresolved },
  { age: 25, expected: candidate },
])("checks every named participant, including a third participant aged $age", ({ age, expected }) => {
  const cast = [...roster, { id: "scout", age }]
  const party = { ...participants, ids: ["hero", "guard", "scout"] }
  for (const ids of [party.ids, [...party.ids].reverse()]) {
    expect(
      decideScreening(
        {
          ...turn,
          participants: { ...party, ids },
          action: { ...ordinary, observations: [count, roll] },
        },
        cast,
      ),
    ).toEqual(expected)
  }
})

it("a choice contradicting a third participant's age stops the whole turn", () => {
  const cast = [...roster, { id: "scout", age: 25 }]
  const choice: Surface = { ...courtship, observations: [roll, { kind: "age", id: "scout", years: 30 }] }
  expect(
    decideScreening(
      {
        ...turn,
        participants: { ...participants, ids: ["hero", "guard", "scout"] },
        narration: ordinary,
        choices: [ordinary, choice],
      },
      cast,
    ),
  ).toEqual({ kind: "reject", reason: "conflict" })
})
