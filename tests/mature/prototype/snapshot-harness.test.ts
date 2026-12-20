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

it.each([1, 3, 5, 12])("checks all records for %i recipients", (size) => {
  succeeds(snapshotHarness("adult", size))
  succeeds(snapshotHarness("ordinary", size))
  const extra = snapshotHarness("adult", size)
  extra.substitute(`member${size}Recipient`, { name: "visitor" })
  held(extra)
})

it("rejects the previously ignored extra denial even outside the typed slot list", () => {
  const h = snapshotHarness("adult")
  h.fault("thirdRecipient" as Slot, "denied")
  held(h)
  expect(h.recover()).toBe(false)
  expect(h.effectCount()).toBe(0)
})

it.each(["member2Recipient", "member2Eligibility", "member2OptIn", "member4OptIn"] as const)(
  "checks additional recipient evidence %s", (slot) => {
    for (const fault of ["missing", "denied", "unknown", "conflict"] as const) {
      const h = snapshotHarness("adult", 5)
      h.fault(slot, fault)
      held(h)
      const pg = snapshotHarness("ordinary", 5)
      pg.fault(slot, fault)
      if (slot === "member2Recipient") held(pg)
      else succeeds(pg)
    }
    const swapped = snapshotHarness("adult", 5)
    swapped.misbind(slot, slot === "member2Recipient" ? "peerRecipient" : "actorOptIn")
    held(swapped)
  },
)

function committed(scenario: "adult" | "ordinary" | "restrictedChoice") {
  const h = snapshotHarness(scenario, 4)
  expect(h.recover()).toBe(false)
  expect(h.prepare()).toBe(true)
  expect(h.recover()).toBe(false)
  expect(h.commit()).toBe(true)
  expect(h.effectCount()).toBe(1)
  return h
}
function withheld(h: Harness) {
  expect(h.disclose()).toBe(false)
  expect(h.recover()).toBe(false)
  expect(h.commit()).toBe(false)
  expect(h.state()).toEqual({ narrationAndEffects: true, disclosed: false })
  expect(h.effectCount()).toBe(1)
}
function recovered(h: Harness) {
  expect(h.disclose()).toBe(false)
  expect(h.recover()).toBe(true)
  h.advance()
  expect(h.recover()).toBe(false)
  expect(h.disclose()).toBe(false)
  expect(h.commit()).toBe(false)
  expect(h.effectCount()).toBe(1)
  expect(h.state()).toEqual({ narrationAndEffects: true, disclosed: true })
}

it.each(["ordinary", "adult", "restrictedChoice"] as const)("recovers stale eligible %s exactly once", (scenario) => {
  const h = committed(scenario)
  h.advance()
  recovered(h)
})
it.each(["join", "leave", "replace"] as const)("never redirects the original turn after %s", (event) => {
  for (const scenario of ["adult", "ordinary"] as const) {
    const h = committed(scenario)
    h.changeAudience(2, event)
    withheld(h)
    h.changeAudience(2, "restoreMember")
    recovered(h)
  }
})
it("rechecks all current consents after commit and waits for both renewals", () => {
  const h = committed("adult")
  h.changeAudience(2, "revoke")
  h.changeAudience(2, "leave")
  h.changeAudience(2, "restoreMember")
  withheld(h)
  h.changeAudience(3, "revoke")
  withheld(h)
  h.changeAudience(2, "renew")
  withheld(h)
  h.changeAudience(3, "renew")
  recovered(h)
})
it("recovery still requires genuine complete records after renewal", () => {
  const h = committed("restrictedChoice")
  h.changeAudience(2, "revoke")
  h.misbind("member2OptIn", "actorOptIn")
  h.changeAudience(2, "renew")
  withheld(h)
})
it("ordinary recovery requires membership but no mature opt-in", () => {
  const h = committed("ordinary")
  h.changeAudience(2, "revoke")
  recovered(h)
})
it("cannot recover a stale uncommitted turn", () => {
  const h = snapshotHarness("adult", 3)
  expect(h.prepare()).toBe(true)
  h.changeAudience(2, "revoke")
  held(h)
  expect(h.recover()).toBe(false)
  expect(h.effectCount()).toBe(0)
})
