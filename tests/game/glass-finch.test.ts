import { it, expect } from "vitest"
import { beginCourt, readCourtRecord, type CourtRecord } from "@/lib/game/court-record"
import { advanceCourt, courtGuidance, savedPostscript } from "@/lib/game/court-postscript"
import { readTide } from "@/lib/game/tideglass"
import { voyageJournal } from "@/lib/game/voyage-journal"
import { toCampaignCard } from "@/lib/game/campaign-library"

const voyage = (side = "ferry", bond = "pact", extra: string[] = []) =>
  readTide({ version: 1, moves: [side, "align", bond, "hide", ...extra, "court"], die: 8 })!
const save = voyage()
const reopen = (record: CourtRecord) => readCourtRecord(JSON.parse(JSON.stringify(record)), save)!
const old = (route: "stairs" | "ferry", stage: "spent" | "answered" = "answered"): CourtRecord => ({
  ...beginCourt(save),
  stage,
  route,
})

it.each([
  ["stairs", 0, "The free pier"],
  ["stairs", 1, "The net loft"],
  ["ferry", 0, "The singing reef"],
  ["ferry", 1, "The pilots’ roost"],
] as const)("restores the two-step %s choice %i at %s", (route, index, landmark) => {
  const record = reopen(old(route))
  const note = savedPostscript(save, record)!
  const offered = note.finch!
  const option = offered.options[index]
  const other = offered.options[1 - index]
  expect(offered.chosen).toBeUndefined()
  expect(advanceCourt(save, record, option.finish)).toEqual(record)
  expect(advanceCourt(save, record, option.draft + " Later.")).toEqual(record)
  expect(courtGuidance(note, option.draft)).toContain(option.result)
  const locked = reopen(advanceCourt(save, record, option.draft))
  expect(advanceCourt(save, locked, other.draft)).toEqual(locked)
  expect(advanceCourt(save, locked, other.finish)).toEqual(locked)
  const accepted = savedPostscript(save, locked)!
  expect(accepted.finch?.chosen?.next).toBe(option.next)
  expect(voyageJournal(save, accepted).goal).toContain(option.next)
  expect(voyageJournal(save, accepted).places).not.toContain(landmark)
  expect(courtGuidance(accepted, option.finish)).toContain(option.ending)
  const done = reopen(advanceCourt(save, locked, option.finish))
  const result = savedPostscript(save, done)!
  expect(result.crossing?.spent).toBe(true)
  expect(result.returnLetter?.answered).toBe(true)
  expect(voyageJournal(save, result).places).toContain(landmark)
  expect(voyageJournal(save, result).outcomes).toContain(option.ending)
  expect(courtGuidance(result, "Next.")).toContain(option.ending)
  expect(courtGuidance(result, "Next.")).not.toContain(other.ending)
  expect(advanceCourt(save, done, option.finish)).toEqual(done)
  expect(advanceCourt(save, done, other.draft)).toEqual(done)
  const card = toCampaignCard({
    sessionId: "test",
    name: "Court",
    status: "playing",
    viewerUserId: "u",
    ownerUserId: "u",
    memory: { starterScenarioId: "sunken-court", tideglass: save, courtRecord: done },
    characterName: "Mira",
    location: null,
    portraitUrl: null,
    portraitAssetKey: null,
    scenarioLabel: null,
    turnCount: 0,
    lastPlayedAt: null,
    nowMs: 0,
  })
  expect(card.prologueLabel).toBe("The Glass Finch · Complete")
  expect(card.voyageLead).toContain(landmark.slice(4))
})

it.each([
  ["writ", "dance", false, "waltz", "dancers"],
  ["ferry", "defy", false, "test my account", "versions"],
  ["writ", "pact", false, "half of the oath", "witness marks"],
  ["ferry", "dance", true, "chart to the light", "leave home"],
] as const)(
  "honors %s %s and departure %s without requiring a personal reply",
  (side, bond, apart, approach, change) => {
    const trip = voyage(side, bond, apart ? ["bell", "melt", "solo", "break"] : [])
    const record: CourtRecord = { ...beginCourt(trip), stage: "spent", route: "ferry" }
    const note = savedPostscript(trip, record)!
    const plan = note.finch!.options[1]
    expect(plan.draft).toContain(approach)
    expect(plan.draft).toContain(note.name)
    expect(plan.ending).toContain(change)
    const active = advanceCourt(trip, record, plan.draft)
    const done = advanceCourt(trip, active, plan.finish)
    expect(savedPostscript(trip, done)?.returnLetter?.answered).toBe(false)
    const late = advanceCourt(trip, done, note.returnLetter!.draft)
    expect(savedPostscript(trip, late)?.finch?.delivered).toBe(true)
    expect(savedPostscript(trip, late)?.returnLetter?.answered).toBe(true)
  },
)

it("rejects inconsistent checkpoints, unknown branches and one crossing’s draft on the other", () => {
  const held = { ...beginCourt(save), route: "stairs", stage: "held" } as const
  const finch = { path: "town", delivered: false }
  expect(savedPostscript(save, held)?.finch).toBeUndefined()
  expect(readCourtRecord({ ...held, finch }, save)).toBeUndefined()
  for (const raw of [
    null,
    [],
    {},
    { path: "other", delivered: false },
    { path: "town", delivered: "yes" },
  ]) {
    expect(readCourtRecord({ ...old("stairs"), finch: raw }, save)).toBeUndefined()
  }
  const ferry = old("ferry")
  expect(
    advanceCourt(save, ferry, savedPostscript(save, old("stairs"))!.finch!.options[0].draft),
  ).toEqual(ferry)
  expect(readCourtRecord({ ...ferry, finch: { ...finch, notes: "private" } }, save)?.finch).toEqual(
    finch,
  )
})

it.each([
  ["stairs", "town", "pier", "shore crab"],
  ["stairs", "bond", "loft", "seventh circle"],
  ["ferry", "town", "reef", "watchman’s chart"],
  ["ferry", "bond", "roost", "other keeps circling"],
] as const)(
  "opens only the earned %s/%s visit from an existing v1 delivery",
  (route, path, place, proof) => {
    const base = old(route, "spent")
    const incomplete = reopen({ ...base, finch: { path, delivered: false } })
    const done = reopen({ ...base, finch: { path, delivered: true } })
    const note = savedPostscript(save, done)!
    const visit = note.finch!.visit!
    expect(visit.place).toBe(place)
    expect(visit.reveal).toContain(proof)
    expect(note.returnLetter?.answered).toBe(false)
    expect(voyageJournal(save, note).goal).toContain("letter")
    const answered = reopen(advanceCourt(save, done, note.returnLetter!.draft))
    const after = savedPostscript(save, answered)!
    expect(after.finch!.visit).toEqual(visit)
    expect(voyageJournal(save, after).goal).toContain(visit.action)
    for (const earlier of [base, incomplete]) {
      const before = savedPostscript(save, earlier)!
      expect(before.finch!.visit).toBeUndefined()
      expect(courtGuidance(before, visit.question)).not.toContain(proof)
    }
    const other = savedPostscript(
      save,
      reopen({
        ...base,
        finch: { path: path === "town" ? "bond" : "town", delivered: true },
      }),
    )!.finch!.visit!
    expect(courtGuidance(note, other.question)).not.toContain(other.reveal)
    expect(courtGuidance(note, visit.question + " Or maybe not.")).not.toContain(proof)
    const prompt = courtGuidance(note, visit.question)
    expect(prompt).toContain(visit.line)
    expect(prompt).toContain(proof)
    expect(prompt).not.toContain(other.reveal)
    expect(advanceCourt(save, done, visit.question)).toEqual(done)
    expect(reopen(done)).toEqual(done)
  },
)
