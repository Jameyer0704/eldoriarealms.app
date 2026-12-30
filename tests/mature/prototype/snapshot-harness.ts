import { decideScreening, type Surface } from "./screening-decision"

// Closed synthetic scenario only. A private manifest stands in for independent
// server reads. Its slots, bindings and classifications are fixture ground truth,
// never inferred from a request, player name, output or a completeness flag.
// Tokens exercise exact record binding in memory, not real authentication.
const required = [
  "requester", "actingHeroOwner", "audience",
  "scene", "heroIdentity", "partnerIdentity", "historyIndex", "previousTurn",
  "currentAction", "parsedNarration", "displayNarration", "choice", "effect",
] as const
const mature = [
  "heroAge", "partnerAge", "heroConsent", "partnerConsent",
] as const
type RecipientSlot = `${"actor" | "peer" | `member${number}`}${"Recipient" | "Eligibility" | "OptIn"}`
export type Slot = (typeof required)[number] | (typeof mature)[number] | RecipientSlot
type Fault = "missing" | "unknown" | "denied" | "conflict"
const scenarios = ["ordinary", "adult", "openerMismatch", "historyConflict", "restrictedChoice",
  "uncertain", "blockedDisplay", "blockedEffect"] as const
type Scenario = (typeof scenarios)[number]

// Synthetic authority, independent of submitted records. Bind the original
// recipient set to this turn. Never retarget a committed turn to new members.
// Indexes address fixture positions only. Symbols stand in for account IDs.
function audienceManifest(size: number) {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError("Expected an audience including the actor")
  const bound = Array.from({ length: size }, (_, i) => Symbol(`account ${i}`))
  const current = new Set(bound)
  const visitors = new Map<symbol, symbol>()
  const revoked = new Set<symbol>()
  const membership: RecipientSlot[] = []
  const gates: RecipientSlot[] = []
  const bindings = new Map<RecipientSlot, symbol>()
  bound.forEach((account, i) => {
    const prefix = i === 0 ? "actor" : i === 1 ? "peer" : `member${i}` as const
    const member: RecipientSlot = `${prefix}Recipient`
    const eligibility: RecipientSlot = `${prefix}Eligibility`
    const consent: RecipientSlot = `${prefix}OptIn`
    membership.push(member)
    gates.push(eligibility, consent)
    for (const slot of [member, eligibility, consent]) bindings.set(slot, account)
  })
  return {
    bound, bindings, membership, gates,
    matches: () => current.size === bound.length && bound.every(id => current.has(id)),
    eligible: () => revoked.size === 0,
    change(index: number, event: "revoke" | "renew" | "leave" | "join" | "replace" | "restoreMember") {
      const account = bound[index]
      if (!Number.isSafeInteger(index) || !account) throw new RangeError("Unknown fixture member")
      switch (event) {
        case "revoke": revoked.add(account); break
        case "renew": revoked.delete(account); break
        case "leave": current.delete(account); break
        case "join":
        case "replace": {
          const visitor = visitors.get(account) ?? Symbol("visitor")
          visitors.set(account, visitor)
          if (event === "replace") current.delete(account)
          current.add(visitor)
          break
        }
        case "restoreMember": {
          const visitor = visitors.get(account)
          if (visitor) current.delete(visitor)
          current.add(account)
          break
        }
        default: throw new Error("Unknown fixture event")
      }
    },
  }
}

// One synthetic turn per instance. No external authority to submit a positive
// fact or to supply a candidate, payload, destination or effect for release.
export function snapshotHarness(scenario: Scenario, audienceSize = 2) {
  const audience = audienceManifest(audienceSize)
  const actor = audience.bound[0]
  const hero = { owner: scenario === "openerMismatch" ? Symbol("other") : actor, id: "hero", age: 24 }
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
    audience: audience.bound,
    scene: [hero, partner], heroIdentity: hero, partnerIdentity: partner,
    historyIndex: [history], previousTurn: history,
    currentAction: clear, parsedNarration: narration,
    displayNarration: scenario === "blockedDisplay" ? blocked : narration,
    choice: scenario === "restrictedChoice" ? restricted : clear,
    effect: scenario === "blockedEffect" ? blocked : clear,
    heroAge: hero.age, partnerAge: partner.age, heroConsent: hero, partnerConsent: partner,
  } satisfies Record<Exclude<Slot, RecipientSlot>, unknown>
  const expected = new Map<Slot, object>()
  for (const key of [...required, ...mature]) expected.set(key, Object.freeze({ key, value: facts[key] }))
  for (const [key, value] of audience.bindings) expected.set(key, Object.freeze({ key, value }))
  const records = new Map<Slot, unknown>(expected)
  const verified = (key: Slot) => expected.has(key) && records.get(key) === expected.get(key)

  function screen() {
    if (!scenarios.includes(scenario)) return false
    for (const key of records.keys()) if (!expected.has(key)) return false
    if (!audience.matches() || !audience.membership.every(verified)) return false
    if (!required.every(verified) || facts.actingHeroOwner !== facts.requester) return false
    // Independent account eligibility (including the player age gate) is
    // simulated, never derived from fictional ages. No history/choice bypass.
    const eligible = audience.eligible() && audience.gates.every(verified)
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
  let effectApplications = 0
  let disclosed = false
  // No new payload, destination or effects on recovery. A stale revision
  // requires explicit recovery and a fresh check of the original turn.
  function release(recover: boolean) {
    if (committed === undefined || disclosed || (!recover && committed !== revision)) return false
    if (!screen()) return false
    disclosed = true
    return true
  }
  return {
    // Fixture-only events from the modeled authority. Renewal cannot repair
    // a missing/substituted record or authorize a different audience.
    changeAudience(...args: Parameters<typeof audience.change>) {
      audience.change(...args)
      revision++
    },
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
      effectApplications++
      return true
    },
    disclose: () => release(false),
    recover: () => release(true),
    effectCount: () => effectApplications,
    state: () => ({ narrationAndEffects: committed !== undefined, disclosed }),
  }
}
