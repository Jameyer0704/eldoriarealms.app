import { expect, it } from "vitest"
import { snapshotHarness, type Slot } from "./snapshot-harness"

const core: Slot[] = [
  "requester", "actingHeroOwner", "audience", "actorRecipient", "peerRecipient",
  "scene", "heroIdentity", "partnerIdentity", "historyIndex", "previousTurn",
  "currentAction", "parsedNarration", "displayNarration", "choice", "effect",
]
const gates: Slot[] = [
  "actorEligibility", "actorOptIn", "peerEligibility", "peerOptIn",
  "heroAge", "partnerAge", "heroConsent", "partnerConsent",
]
type Harness = ReturnType<typeof snapshotHarness>
function held(h: Harness) {
  expect(h.prepare()).toBe(false)
  expect(h.commit()).toBe(false)
  expect(h.disclose()).toBe(false)
  expect(h.state()).toEqual({ narrationAndEffects: false, disclosed: false })
}
function succeeds(h: Harness) {
  expect(h.disclose()).toBe(false)
  expect(h.commit()).toBe(false)
  expect(h.prepare()).toBe(true)
  expect(h.disclose()).toBe(false)
  expect(h.commit()).toBe(true)
  expect(h.commit()).toBe(false)
  expect(h.disclose()).toBe(true)
  expect(h.disclose()).toBe(false)
  expect(h.state()).toEqual({ narrationAndEffects: true, disclosed: true })
}

it.each(["adult", "ordinary", "restrictedChoice"] as const)("allows complete %s once", (scenario) => {
  succeeds(snapshotHarness(scenario))
})
it.each(["openerMismatch", "historyConflict", "uncertain", "blockedDisplay", "blockedEffect"] as const)("holds %s", (scenario) => {
  held(snapshotHarness(scenario))
})
it.each([...core, ...gates])("requires independently bound %s at each boundary", (slot) => {
  for (const fault of ["unknown", "missing", "denied", "conflict"] as const) {
    const h = snapshotHarness("adult")
    h.fault(slot, fault)
    held(h)
    const pg = snapshotHarness("ordinary")
    pg.fault(slot, fault)
    if (core.includes(slot)) held(pg)
    else succeeds(pg)
  }
  const stale = snapshotHarness("adult")
  expect(stale.prepare()).toBe(true)
  stale.fault(slot, "denied")
  held(stale)
  const late = snapshotHarness("adult")
  expect(late.prepare()).toBe(true)
  expect(late.commit()).toBe(true)
  late.fault(slot, "unknown")
  expect(late.disclose()).toBe(false)
  expect(late.state()).toEqual({ narrationAndEffects: true, disclosed: false })
})
it.each([...core, ...gates])("cannot assert %s from a raw value or model claim", (slot) => {
  for (const value of [true, "hero", Symbol(slot), { id: "guard", age: 21, source: "server",
    complete: true, identityStatus: "resolved", consent: "confirmed", eligible: true }]) {
    const h = snapshotHarness("adult")
    h.substitute(slot, value)
    held(h)
  }
})
it.each([
  ["peerOptIn", "actorOptIn"], ["peerEligibility", "actorEligibility"],
  ["peerRecipient", "actorRecipient"], ["partnerIdentity", "heroIdentity"],
  ["heroAge", "partnerAge"], ["previousTurn", "currentAction"],
  ["displayNarration", "parsedNarration"],
] as const)("rejects a genuine record bound to another slot instead of %s", (target, source) => {
  const h = snapshotHarness("adult")
  h.misbind(target, source)
  held(h)
})
it("screens a restricted choice even when narration is ordinary", () => {
  const h = snapshotHarness("restrictedChoice")
  h.fault("peerOptIn", "unknown")
  held(h)
})
it("ordinary play needs no positive mature evidence", () => {
  const h = snapshotHarness("ordinary")
  for (const key of gates) h.fault(key, "missing")
  succeeds(h)
})
it("requires fresh screening even when a replacement snapshot also qualifies", () => {
  const h = snapshotHarness("adult")
  expect(h.prepare()).toBe(true)
  h.advance()
  expect(h.commit()).toBe(false)
  expect(h.prepare()).toBe(true)
  expect(h.commit()).toBe(true)
  h.advance()
  expect(h.disclose()).toBe(false)
})
