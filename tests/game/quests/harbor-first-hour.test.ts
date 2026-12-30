import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { readQuestProgress, readQuestFlags } from "@/lib/game/quests/progress"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import {
  confirmMapArrivalInMemory,
  readExploreTravelWorldState,
  resolveTravel,
} from "@/lib/game/explore/travel-resolve"
import { neighbors } from "@/lib/game/explore/travel-graph"
import type { LocationId } from "@/lib/game/locations"

// Synthetic first-hour drive: no narrator, no browser, no database.
// Turn inputs stand in for what a live turn would hand settleAuthoredTurnOnSave.

const QUEST = "q_harbor_names_that_fade"

type Mem = StoryMemory & Record<string, unknown>

function newHarbor(): Mem {
  const m = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" })
  return {
    ...m,
    world: { currentLocationId: "loc_harbor_docks", discoveredLocationIds: ["loc_harbor_docks"], deadNpcIds: [] },
  } as unknown as Mem
}

function progress(m: Mem) {
  return readQuestProgress(m).find((p) => p.questId === QUEST)
}

function current(m: Mem): string[] {
  return progress(m)?.currentStepIds ?? []
}

function done(m: Mem): string[] {
  return progress(m)?.doneStepIds ?? []
}

function flags(m: Mem): string[] {
  return readQuestFlags(m)
}

function here(m: Mem): string {
  return String((m.world as { currentLocationId?: string } | undefined)?.currentLocationId ?? "")
}

function reload(m: Mem): Mem {
  return JSON.parse(JSON.stringify(m)) as Mem
}

function turn(m: Mem, input: Record<string, unknown>): Mem {
  return settleAuthoredTurnOnSave(m, {
    turn: 1,
    presentNpcIds: [],
    storyItemIds: [],
    ...input,
  } as never).memory as Mem
}

function walk(m: Mem, to: string): { memory: Mem; ok: boolean; refused?: string } {
  const from = here(m) as LocationId
  const result = resolveTravel(
    { from, to: to as LocationId, mode: "walk" },
    readExploreTravelWorldState(m as never, from),
    m as never,
  ) as { ok: boolean; refused?: string; memory?: Mem }
  if (!result.ok) return { memory: m, ok: false, refused: result.refused }
  const next = (result.memory ?? m) as Mem
  const world = { ...((next.world as object) ?? {}), currentLocationId: to }
  return { memory: { ...next, world } as Mem, ok: true }
}

function walkPath(m: Mem, path: string[]): Mem {
  let cur = m
  for (const to of path) {
    const r = walk(cur, to)
    expect(r.ok, `walk ${here(cur)} -> ${to} refused: ${r.refused ?? ""}`).toBe(true)
    cur = r.memory
  }
  return cur
}

function at(m: Mem, locationId: string): Mem {
  return { ...m, world: { ...((m.world as object) ?? {}), currentLocationId: locationId } } as Mem
}

function bridgeWalk(m: Mem, from: string, to: string) {
  const start = at(m, from)
  return resolveTravel(
    { from: from as LocationId, to: to as LocationId, mode: "walk" },
    readExploreTravelWorldState(start as never, from as LocationId),
    start as never,
  ) as { ok: boolean; refused?: string }
}

function bridgeMap(m: Mem, from: string, to: string): string {
  const start = at(m, from)
  const after = confirmMapArrivalInMemory(start as never, to as LocationId) as Mem
  return here(after)
}

type Branch = "ysra" | "orren"

function drive(branch: Branch, opts?: { reloadMid?: boolean; tagged?: boolean }) {
  const log: string[] = []
  let m = newHarbor()
  log.push("new:" + (progress(m)?.status ?? "journal"))

  m = completeOpeningScene(m) as Mem
  expect(done(m)).toContain("sign_list")
  expect(current(m)).toEqual(["trust_register"])
  log.push("sign_list done")

  const trustText =
    branch === "ysra"
      ? "Give the register to Ysra and cast off"
      : "Hold the ferry and trust Orren with the book"
  m = turn(m, {
    locationId: "loc_harbor_docks",
    lastChoiceText: trustText,
    presentNpcIds: ["ysra_venn", "orren_vale"],
  })
  expect(done(m)).toContain("trust_register")
  const branchStep = branch === "ysra" ? "cross_ysra" : "copy_orren"
  expect(current(m)).toEqual([branchStep])
  log.push("trust_register done -> " + branchStep)

  if (branch === "ysra") {
    m = turn(m, { locationId: "loc_harbor_docks", storyItemIds: ["i_salt_glass_bead"] })
  } else {
    m = walkPath(m, ["loc_tide_observatory"])
    m = turn(m, { locationId: "loc_tide_observatory", storyItemIds: ["i_forged_seal_rubbing"] })
  }
  expect(done(m)).toContain(branchStep)
  expect(current(m)).toEqual(["archive_search"])
  log.push(branchStep + " done -> archive_search")

  if (opts?.reloadMid) {
    m = reload(m)
    expect(current(m)).toEqual(["archive_search"])
    expect(done(m)).toContain(branchStep)
  }

  if (here(m) === "loc_tide_observatory") m = walkPath(m, ["loc_salt_archive"])
  else m = walkPath(m, ["loc_tide_observatory", "loc_salt_archive"])

  m = turn(m, {
    locationId: "loc_salt_archive",
    dice: { skill: "Investigation", dc: 13, success: true },
  })
  expect(done(m)).toContain("archive_search")
  expect(current(m)).toEqual(["trace_buyer"])
  log.push("archive_search done -> trace_buyer")

  m = walkPath(m, ["loc_tide_observatory", "loc_harbor_docks", "loc_salt_market", "loc_maren_manor"])

  // Untagged: the player's own action addresses Cael. Tagged: the narrator quest tag.
  m = turn(m, {
    locationId: "loc_maren_manor",
    presentNpcIds: ["cael_maren"],
    ...(opts?.tagged
      ? { questTags: [{ questId: "q-harbor-names-that-fade", stepId: "trace-buyer" }] }
      : { lastChoiceText: "Confront Lord Cael Maren about the forged seal" }),
  })
  expect(done(m)).toContain("trace_buyer")
  expect(current(m)).toEqual(["vane_ambush"])
  log.push("trace_buyer done -> vane_ambush")

  m = walkPath(m, ["loc_salt_market", "loc_harbor_docks"])
  // Content places vane-ambush at loc-harbor-docks (batch-01-harbor.json:173).
  m = turn(m, {
    locationId: "loc_harbor_docks",
    flags: [...flags(m), "boss_vane_done"],
  })
  expect(done(m)).toContain("vane_ambush")
  expect(current(m)).toEqual(["manor_pact"])
  log.push("vane_ambush done -> manor_pact")

  expect(flags(m)).not.toContain("chapter_2_complete")
  expect(bridgeWalk(m, "loc_harbor_docks", "loc_lantern_bridge").ok).toBe(false)
  expect(bridgeWalk(m, "loc_lantern_bridge", "loc_harbor_docks").ok).toBe(false)
  expect(bridgeMap(m, "loc_harbor_docks", "loc_lantern_bridge")).toBe("loc_harbor_docks")
  expect(bridgeMap(m, "loc_lantern_bridge", "loc_harbor_docks")).toBe("loc_lantern_bridge")

  m = walkPath(m, ["loc_salt_market", "loc_maren_manor"])
  m = turn(m, {
    locationId: "loc_maren_manor",
    presentNpcIds: ["cael_maren"],
    lastChoiceText: "heart: Ally publicly with Cael against the Crown clerks",
  })
  expect(done(m)).toContain("manor_pact")
  expect(progress(m)?.status).toBe("complete")
  expect(flags(m)).toContain("chapter_2_complete")
  log.push("manor_pact done; chapter_2_complete")

  m = walkPath(m, ["loc_salt_market", "loc_harbor_docks"])
  expect(bridgeWalk(m, "loc_harbor_docks", "loc_lantern_bridge").ok).toBe(true)
  expect(bridgeWalk(m, "loc_lantern_bridge", "loc_harbor_docks").ok).toBe(true)
  expect(bridgeMap(m, "loc_harbor_docks", "loc_lantern_bridge")).toBe("loc_lantern_bridge")
  expect(bridgeMap(m, "loc_lantern_bridge", "loc_harbor_docks")).toBe("loc_harbor_docks")

  const end = reload(m)
  expect(progress(end)?.status).toBe("complete")
  expect(done(end)).toEqual(expect.arrayContaining([
    "sign_list",
    "trust_register",
    branchStep,
    "archive_search",
    "trace_buyer",
    "vane_ambush",
    "manor_pact",
  ]))
  expect(flags(end)).toContain("chapter_2_complete")
  expect(bridgeWalk(end, "loc_harbor_docks", "loc_lantern_bridge").ok).toBe(true)

  return { m, log }
}

describe("Harbor first hour through the quest engine", () => {
  it("Ysra branch completes the chain with no narrator tags, opens Lantern Bridge, and survives reload", () => {
    const { log } = drive("ysra", { reloadMid: true })
    expect(log.at(-1)).toContain("chapter_2_complete")
  })

  it("Orren branch completes the chain with no narrator tags, opens Lantern Bridge, and survives reload", () => {
    const { log } = drive("orren", { reloadMid: true })
    expect(log.at(-1)).toContain("chapter_2_complete")
  })

  it("Ysra branch completes the chain with the narrator tag on trace-buyer", () => {
    const { log } = drive("ysra", { reloadMid: true, tagged: true })
    expect(log.at(-1)).toContain("chapter_2_complete")
  })

  it("Orren branch completes the chain with the narrator tag on trace-buyer", () => {
    const { log } = drive("orren", { reloadMid: true, tagged: true })
    expect(log.at(-1)).toContain("chapter_2_complete")
  })

  it("trace-buyer does not complete from presence alone without a talk action or quest tag", () => {
    let m = newHarbor()
    m = completeOpeningScene(m) as Mem
    m = turn(m, {
      locationId: "loc_harbor_docks",
      lastChoiceText: "Give the register to Ysra and cast off",
      presentNpcIds: ["ysra_venn", "orren_vale"],
    })
    m = turn(m, { locationId: "loc_harbor_docks", storyItemIds: ["i_salt_glass_bead"] })
    m = turn(m, {
      locationId: "loc_salt_archive",
      dice: { skill: "Investigation", dc: 13, success: true },
    })
    expect(current(m)).toEqual(["trace_buyer"])
    m = turn(m, {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      lastChoiceText: "Look around the rain-soaked hall",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  // CONTENT BLOCKER (Sage): the Harbor Vaults exit reveal lists dashed ids
  // content/eldoria/locations/batch-01-harbor.json:91-92 and :407-408
  // (questId "q-harbor-names-that-fade", stepId "vane-ambush").
  // Quest progress stores underscored ids (q_harbor_names_that_fade / vane_ambush),
  // and lib/game/explore/conditions.ts:124-127 compares them exactly, so the vaults
  // stay hidden while vane_ambush is current unless the player holds archive-key.
  // Not edited: content is out of scope, and the step itself completes at the Docks.
  it.fails("Harbor Vaults open from the Docks while vane_ambush is the current step", () => {
    let m = newHarbor()
    m = completeOpeningScene(m) as Mem
    m = turn(m, {
      locationId: "loc_harbor_docks",
      lastChoiceText: "Give the register to Ysra and cast off",
      presentNpcIds: ["ysra_venn", "orren_vale"],
    })
    m = turn(m, { locationId: "loc_harbor_docks", storyItemIds: ["i_salt_glass_bead"] })
    m = turn(m, {
      locationId: "loc_salt_archive",
      dice: { skill: "Investigation", dc: 13, success: true },
    })
    m = turn(m, {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      questTags: [{ questId: "q-harbor-names-that-fade", stepId: "trace-buyer" }],
    })
    expect(current(m)).toEqual(["vane_ambush"])
    const open = neighbors("loc_harbor_docks" as LocationId, m as never).map((n) => n.to)
    expect(open).toContain("loc_harbor_vaults")
  })
})
