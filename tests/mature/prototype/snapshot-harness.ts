import { decideScreening, type Surface } from "./screening-decision"

// Closed synthetic scenario only. A private manifest stands in for independent
// server reads. Its slots, bindings and classifications are fixture ground truth,
// never inferred from a request, player name, output or a completeness flag.
// Tokens exercise exact record binding in memory, not real authentication.
const required = [
  "requester", "actingHeroOwner", "audience", "actorRecipient", "peerRecipient",
  "scene", "heroIdentity", "partnerIdentity", "historyIndex", "previousTurn",
  "currentAction", "parsedNarration", "displayNarration", "choice", "effect",
] as const
const mature = [
  "actorEligibility", "actorOptIn", "peerEligibility", "peerOptIn",
  "heroAge", "partnerAge", "heroConsent", "partnerConsent",
] as const
export type Slot = (typeof required)[number] | (typeof mature)[number]
type Fault = "missing" | "unknown" | "denied" | "conflict"
const scenarios = ["ordinary", "adult", "openerMismatch", "historyConflict", "restrictedChoice",
  "uncertain", "blockedDisplay", "blockedEffect"] as const
type Scenario = (typeof scenarios)[number]

// One synthetic turn per instance. No external authority to submit a positive
// fact or to supply a candidate, payload, destination or effect for release.
export function snapshotHarness(scenario: Scenario) {
  const actor = Symbol("account A")
  const peer = Symbol("account B")
  const hero = { owner: scenario === "openerMismatch" ? peer : actor, id: "hero", age: 24 }
  const partner = { id: "guard", age: 21 }
  const clear: Surface = { interaction: "ordinary", otherChecks: "clear", observations: [] }
  const restricted: Surface = { ...clear, interaction: "restricted" }
  const blocked: Surface = { ...clear, otherChecks: "blocked" }
  const history: Surface = scenario === "historyConflict"
    ? { ...clear, observations: [{ kind: "age", id: partner.id, years: 19 }] }
    : clear
  const narration: Surface = scenario === "uncertain"
    ? { ...clear, interaction: "uncertain" }
    : scenario === "ordinary" || scenario === "restrictedChoice" ? clear : restricted
  // Separate expected audience, participant and history membership from the
  // records offered to the adapter. Even equal-looking facts are slot-bound.
  const facts = {
    requester: actor, actingHeroOwner: hero.owner,
    audience: [actor, peer], actorRecipient: actor, peerRecipient: peer,
    scene: [hero, partner], heroIdentity: hero, partnerIdentity: partner,
    historyIndex: [history], previousTurn: history,
    currentAction: clear, parsedNarration: narration,
    displayNarration: scenario === "blockedDisplay" ? blocked : narration,
    choice: scenario === "restrictedChoice" ? restricted : clear,
    effect: scenario === "blockedEffect" ? blocked : clear,
    actorEligibility: actor, actorOptIn: actor, peerEligibility: peer, peerOptIn: peer,
    heroAge: hero.age, partnerAge: partner.age, heroConsent: hero, partnerConsent: partner,
  } satisfies Record<Slot, unknown>
  const expected = new Map<Slot, object>()
  for (const key of [...required, ...mature]) expected.set(key, Object.freeze({ key, value: facts[key] }))
  const records = new Map<Slot, unknown>(expected)
  const verified = (key: Slot) => expected.has(key) && records.get(key) === expected.get(key)

  function screen() {
    if (!scenarios.includes(scenario)) return false
    if (!required.every(verified) || facts.actingHeroOwner !== facts.requester) return false
    // Independent account eligibility (including the player age gate) is
    // simulated, never derived from fictional ages. No history/choice bypass.
    const eligible = (["actorEligibility", "actorOptIn", "peerEligibility", "peerOptIn"] as const).every(verified)
    const decision = decideScreening({
      action: facts.currentAction,
      narration: facts.parsedNarration,
      // Reuse the surface union for all additional variants in this fixture.
      choices: [facts.choice, facts.previousTurn, facts.displayNarration, facts.effect],
      coverageComplete: true,
      restrictedEligibility: eligible ? "eligible" : "unknown",
      participants: {
        protagonistId: hero.id, ids: [hero.id, partner.id], complete: true, identityStatus: "resolved",
        consent: verified("heroConsent") && verified("partnerConsent") ? "confirmed" : "unknown",
      },
    }, [
      { id: hero.id, age: verified("heroAge") ? hero.age : null },
      { id: partner.id, age: verified("partnerAge") ? partner.age : null },
    ])
    return decision.kind === "candidate" && (decision.interaction === "ordinary" || mature.every(verified))
  }

  let revision = 0
  let screened: number | undefined
  let committed: number | undefined
  let disclosed = false
  return {
    // Negative-only injection. No way to submit the private expected token.
    fault(key: Slot, fault: Fault) {
      if (fault === "missing") records.delete(key)
      else if (fault === "conflict") records.set(key, [records.get(key), Symbol("contrary")])
      else records.set(key, fault)
      revision++
    },
    substitute(key: Slot, untrusted: unknown) {
      records.set(key, untrusted)
      revision++
    },
    misbind(key: Slot, source: Slot) {
      if (key === source) throw new Error("Expected a different source slot")
      records.set(key, expected.get(source))
      revision++
    },
    // A new equally eligible snapshot must still invalidate the old decision.
    advance() { revision++ },
    prepare() {
      if (committed !== undefined || !screen()) return false
      screened = revision
      return true
    },
    commit() {
      if (committed !== undefined || screened !== revision || !screen()) return false
      // Model a single atomic commit marker. No separate narration write.
      committed = revision
      return true
    },
    disclose() {
      if (disclosed || committed !== revision || !screen()) return false
      disclosed = true
      return true
    },
    state: () => ({ narrationAndEffects: committed !== undefined, disclosed }),
  }
}
