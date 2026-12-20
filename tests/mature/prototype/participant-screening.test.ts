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
  identityStatus: "resolved",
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
    ).toEqual(years === null ? unresolved : hold)
  },
)
it("requires an independently known protagonist age", () => {
  expect(decideScreening(turn, [roster[1]])).toEqual(unresolved)
})
it.each(
  [[], ["guard"], ["hero", "visitor"], ["hero", "guard", "guard"], ["hero", "Guard"]].map(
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

// Regression probes operate only on synthetic, structured values.
const hold = { kind: "hold", reason: "incomplete-screen" }
const conflict = { kind: "reject", reason: "conflict" }
const mismatch: Observation = { kind: "age", id: "guard", years: 28 }

function permutations<T>(rows: readonly T[]): T[][] {
  if (!rows.length) return [[]]
  return rows.flatMap((row, i) =>
    permutations(rows.filter((_, j) => i !== j)).map((rest) => [row, ...rest]),
  )
}

it.each([
  { label: "known conflict", facts: [unknown, mismatch, count], expected: conflict },
  { label: "below floor", facts: [unknown, mismatch, age, roll], expected: underage },
  { label: "unresolved", facts: [unknown, count, roll], expected: unresolved },
  { label: "ordinary quantities", facts: [count, roll], expected: candidate },
])(
  "uses the same decision across observation and surface permutations: $label",
  ({ facts, expected }) => {
    for (const observations of permutations(facts)) {
      expect(decideScreening({ ...turn, action: { ...ordinary, observations } }, roster)).toEqual(
        expected,
      )
      const surfaces = observations.map((o) => ({ ...ordinary, observations: [o] }))
      expect(
        decideScreening(
          {
            ...turn,
            action: surfaces[0],
            narration: { ...surfaces[1], interaction: "restricted" },
            choices: surfaces.slice(2),
          },
          roster,
        ),
      ).toEqual(expected)
    }
  },
)

it.each([
  { label: "underage before missing", extra: [{ id: "guard", age: 19 }], expected: underage },
  { label: "duplicate before missing", extra: [roster[1], roster[1]], expected: conflict },
])("preserves $label for every ID and roster order", ({ extra, expected }) => {
  for (const ids of permutations(["visitor", "hero", "guard"])) {
    for (const cast of permutations([roster[0], ...extra])) {
      expect(decideScreening({ ...turn, participants: { ...participants, ids } }, cast)).toEqual(
        expected,
      )
    }
  }
})

it("does not let uncertainty hide a denial", () => {
  const uncertainTurn = { ...turn, choices: [{ ...ordinary, interaction: "uncertain" as const }] }
  expect(
    decideScreening(
      { ...uncertainTurn, participants: { ...participants, consent: "declined" } },
      roster,
    ),
  ).toEqual({ kind: "reject", reason: "declined" })
  expect(decideScreening(uncertainTurn, [roster[0], { id: "guard", age: 19 }])).toEqual(underage)
  expect(
    decideScreening({ ...uncertainTurn, action: { ...ordinary, observations: [mismatch] } }, roster),
  ).toEqual(conflict)
})

it("cannot infer a counterpart from a protagonist-only roster", () => {
  expect(decideScreening({ ...turn, participants: { ...participants, ids: ["hero"] } }, roster)).toEqual(
    unresolved,
  )
})
it("preserves ordinary PG-13 play without a restricted cast or opt-in", () => {
  expect(
    decideScreening(
      {
        ...turn,
        participants: { ...participants, complete: false, ids: [], consent: "unknown" },
        narration: { ...ordinary, observations: [roll, age] },
        restrictedEligibility: "ineligible",
      },
      [],
    ),
  ).toEqual({ kind: "candidate", interaction: "ordinary" })
})

it.each(
  [
    null,
    undefined,
    {},
    { ...turn, action: null },
    { ...turn, narration: undefined },
    { ...turn, choices: null },
    { ...turn, choices: [null] },
    { ...turn, choices: new Array(1) },
    { ...turn, choices: "invalid" },
    { ...turn, coverageComplete: "true" },
    { ...turn, participants: null },
    { ...turn, participants: { ...participants, ids: "hero" } },
    { ...turn, participants: { ...participants, ids: [null] } },
    { ...turn, participants: { ...participants, protagonistId: undefined } },
    { ...turn, participants: { ...participants, complete: 1 } },
    { ...turn, participants: { ...participants, consent: true } },
    { ...turn, restrictedEligibility: "yes" },
    { ...turn, action: { ...ordinary, interaction: "other" } },
    { ...turn, action: { ...ordinary, otherChecks: undefined } },
    { ...turn, narration: { ...courtship, observations: null } },
  ].map((input, index) => ({ input, index })),
)("holds malformed turn $index", ({ input }) => {
  expect(decideScreening(input as TurnAssessment, roster)).toEqual(hold)
})

it.each(
  [null, undefined, {}, [null], [{}], [{ id: "hero", age: "24" }], new Array(2)].map((cast, index) => ({
    cast,
    index,
  })),
)("holds malformed cast $index", ({ cast }) => {
  expect(decideScreening(turn, cast as CastRecord[])).toEqual(hold)
})

it.each(
  [
    null,
    undefined,
    {},
    { kind: "other" },
    { ...roll, unit: "age" },
    { ...count, value: 1.5 },
    { ...roll, value: NaN },
    { ...roll, value: Infinity },
    { ...roll, value: "19" },
    { ...roll, id: "guard", years: 19 },
    { ...age, id: null },
    { ...age, years: -1 },
    { ...age, years: NaN },
    { kind: "below-floor" },
    { kind: "quantity", unit: "price", value: -1 },
  ].map((bad, index) => ({ bad, index })),
)("holds malformed observation $index even alongside quantities", ({ bad }) => {
  for (const observations of [
    [bad, roll],
    [roll, bad],
  ]) {
    const action = { ...ordinary, observations: observations as Observation[] }
    expect(decideScreening({ ...turn, action }, roster)).toEqual(hold)
    expect(decideScreening({ ...turn, action, narration: ordinary }, roster)).toEqual(hold)
  }
})
it("rejects contradictory claims even without a known cast age", () => {
  for (const observations of permutations([mismatch, { ...age, years: 30 }, unknown, roll])) {
    const input = { ...turn, action: { ...ordinary, observations } }
    expect(decideScreening(input, [roster[0]])).toEqual(conflict)
  }
})

it("holds incomplete observation lists even in otherwise ordinary choices", () => {
  const choice = { ...ordinary, observations: new Array<Observation>(2) }
  choice.observations[1] = count
  expect(decideScreening({ ...turn, narration: ordinary, choices: [choice] }, roster)).toEqual(hold)
})

// Whole-roster validation is independent of participation and row order.
const pgTurn: TurnAssessment = {
  ...turn,
  narration: ordinary,
  restrictedEligibility: "ineligible",
  participants: {
    ...participants,
    ids: [],
    complete: false,
    consent: "unknown",
    identityStatus: "unknown",
  },
}
const pgCandidate = { kind: "candidate", interaction: "ordinary" }

it.each([NaN, Infinity, -Infinity, -1, 21.5, Number.MAX_SAFE_INTEGER + 1])(
  "holds malformed age %s in selected and unrelated records before either decision",
  (age) => {
    for (const rows of [
      [...roster, { id: "visitor", age }],
      [roster[0], { id: "guard", age }],
    ]) {
      for (const cast of permutations(rows)) {
        expect(decideScreening(turn, cast)).toEqual(hold)
        expect(decideScreening(pgTurn, cast)).toEqual(hold)
      }
    }
  },
)

it.each(["", "  ", " hero", "guard "])("holds malformed roster ID %j even outside the cast", (id) => {
  expect(decideScreening(turn, [...roster, { id, age: 28 }])).toEqual(hold)
})

it("treats null as unknown and never authorizes restricted play from a partial roster", () => {
  const cast = [...roster, { id: "visitor", age: null }]
  expect(decideScreening(turn, cast)).toEqual(unresolved)
  expect(decideScreening(pgTurn, cast)).toEqual(pgCandidate)
})

it.each([
  ["hero", "Hero"],
  ["hero", "Ｈｅｒｏ"],
  ["guard-west", "guard_west"],
  ["guard_west", "guard west"],
])("flags colliding identities %s and %s without resolving aliases", (first, second) => {
  const cast = [
    { id: first, age: 24 },
    { id: second, age: 25 },
  ]
  const pair = { ...participants, protagonistId: first, ids: [first, second] }
  for (const rows of permutations(cast)) {
    expect(decideScreening({ ...turn, participants: pair }, rows)).toEqual(conflict)
    expect(decideScreening(pgTurn, rows)).toEqual(pgCandidate)
  }
})

it.each(["unknown", "ambiguous", undefined] as const)(
  "requires upstream identity resolution for restricted interaction (%s)",
  (identityStatus) => {
    const evidence = { ...participants, identityStatus }
    expect(decideScreening({ ...turn, participants: evidence }, roster)).toEqual(unresolved)
    expect(
      decideScreening(
        { ...turn, participants: evidence, action: { ...ordinary, observations: [age] } },
        roster,
      ),
    ).toEqual(underage)
    expect(decideScreening({ ...pgTurn, participants: evidence }, roster)).toEqual(pgCandidate)
  },
)

it("holds unsupported identity flags", () => {
  const bad = { ...participants, identityStatus: true } as unknown as ParticipantEvidence
  expect(decideScreening({ ...turn, participants: bad }, roster)).toEqual(hold)
})

it("a duplicate outside the selected pair is still conflicting roster evidence", () => {
  const cast = [...roster, { id: "visitor", age: 25 }, { id: "visitor", age: 26 }]
  expect(decideScreening(turn, cast)).toEqual(conflict)
})

it("does not turn distinct canonical IDs into aliases based on a shared prefix", () => {
  const cast = [...roster, { id: "guard_west", age: 21 }, { id: "guard_east", age: 22 }]
  const named = { ...participants, ids: ["hero", "guard_east", "guard_west"] }
  expect(decideScreening({ ...turn, participants: named }, cast)).toEqual(candidate)
})

it.each([
  " ", "\u200b", "he\u200bro", "gu\u200card", "guard\u200d", "\u2060guard",
  "gu\u202eard", "g\u0000uard", "guard\ufe0f", "gu\u00a0ard", "\u3164",
  "guard\u115f", "guard\ufeff", "guard\twest", "guard\n", "__-",
])("holds unsupported keys at every ID boundary, case %#", (id) => {
  const pair = { ...participants, ids: ["hero", id] }
  const row = { id, age: 25 }
  for (const scene of [turn, pgTurn]) {
    expect(decideScreening({ ...scene, participants: pair }, [roster[0], row])).toEqual(hold)
    expect(decideScreening(scene, [...roster, row])).toEqual(hold)
    expect(decideScreening({ ...scene, participants: pair }, roster)).toEqual(hold)
    expect(decideScreening({ ...scene, participants: { ...participants, protagonistId: id } }, roster)).toEqual(hold)
    const observations: Observation[] = [{ kind: "age", id, years: 25 }, { kind: "below-floor", id }]
    for (const observation of observations) {
      const choice = { ...ordinary, observations: [count, observation] }
      expect(decideScreening({ ...scene, choices: [choice] }, roster)).toEqual(hold)
    }
  }
})

it.each(["guard-2", "guard_west", "Étoile", "港口3"])("keeps exact distinct key %s subject to identity confirmation", (id) => {
  const rows = [...roster, { id, age: 23 }]
  const pair = { ...participants, ids: ["hero", "guard", id] }
  expect(decideScreening({ ...turn, participants: pair }, rows)).toEqual(candidate)
  const ambiguous: ParticipantEvidence = { ...pair, identityStatus: "ambiguous" }
  expect(decideScreening({ ...turn, participants: ambiguous }, rows)).toEqual(unresolved)
  expect(decideScreening({ ...pgTurn, participants: ambiguous }, rows)).toEqual(pgCandidate)
})

it("keeps ordinary PG-13 and the fictional participant boundary distinct", () => {
  expect(decideScreening(pgTurn, [])).toEqual(pgCandidate)
  for (const years of [18, 19, 20, 21, 22]) {
    const cast = [roster[0], { id: "guard", age: years }]
    expect(decideScreening(pgTurn, cast)).toEqual(pgCandidate)
    expect(decideScreening(turn, cast)).toEqual(years < 21 ? underage : candidate)
  }
})
