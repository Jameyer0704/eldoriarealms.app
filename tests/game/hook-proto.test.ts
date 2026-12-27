// PROVISIONAL (Wren, pending Jaden)
import { describe, expect, it } from "vitest"
import {
  AUTHORED_SIGN_LIST_OPENING,
  DOCKS,
  FERRY_LINE,
  HIDDEN_SCENES,
  HOOK_CHOICES,
  LANTERN_BRIDGE,
  REGION_OPENERS,
  answerHook,
  arriveAtDocks,
  authoredLock,
  beginTurn1,
  hookFerryOffer,
  currentView,
  questRow,
  readHookState,
  reloadMemory,
  requestHookFerryAgain,
  seededStart,
  serializeMemory,
  isSpawnCandidate,
  tryTravel,
} from "@/lib/game/hook/first-turn-hook"
import { readQuestFlags } from "@/lib/game/quests/progress"

const fresh = () => ({ scene: { where: "Rivervale" }, questFlags: [] as string[], npcs: [] })

describe("PROVISIONAL turn-1 hook prototype", () => {
  // loc-salt-market is hand-set test coverage only: no live start reaches it today
  // (PROVISIONAL (Leo/Wren, pending Jaden): Harbor is a single start chunk on the Docks).
  it("Harbor non-Docks start shows the hook with the harbor-estuary opener and 3 choices", () => {
    const { view, memory } = beginTurn1(fresh(), { locationId: "loc-salt-market" })
    expect(view.hookShown).toBe(true)
    expect(view.startKind).toBe("harbor-non-docks")
    expect(view.speakerId).toBe("miri-lark")
    expect(view.lines[0]).toBe(REGION_OPENERS["harbor-estuary"])
    expect(view.lines.join("\n")).toContain("Miri holds out the note.")
    expect(view.choices.map((c) => c.id)).toEqual(["heart", "wit", "risk"])
    expect(HOOK_CHOICES).toHaveLength(3)
    expect(questRow(memory)?.status).toBe("available")
  })

  it("Docks start shows no hook and the authored sign-list opening", () => {
    const { view, memory } = beginTurn1(fresh(), { locationId: DOCKS })
    expect(view.hookShown).toBe(false)
    expect(view.choices).toEqual([])
    expect(view.lines).toEqual([AUTHORED_SIGN_LIST_OPENING])
    expect(view.lines.join(" ")).not.toContain("Miri")
    const row = questRow(memory)
    expect(row?.status).toBe("active")
    expect(row?.currentStepIds).toEqual(["sign_list"])
  })

  it("Rivervale start + heart ferries once, lands at the Docks, quest active at sign-list", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    expect(t1.view.hookShown).toBe(true)
    expect(t1.view.lines[0]).toBe(REGION_OPENERS.rivervale)
    const r = answerHook(t1.memory, "heart")
    expect(r.ok).toBe(true)
    expect(r.lines[0]).toBe(FERRY_LINE)
    expect(r.lines[1]).toBe(AUTHORED_SIGN_LIST_OPENING)
    const st = readHookState(r.memory)!
    expect(st.currentLocationId).toBe(DOCKS)
    expect(st.ferryUsed).toBe(true)
    const row = questRow(r.memory)
    expect(row?.status).toBe("active")
    expect(row?.currentStepIds).toEqual(["sign_list"])
  })

  // Hand-set test coverage only: no live start reaches loc-salt-market today.
  it("Harbor non-Docks + heart goes to the Docks without a ferry", () => {
    const t1 = beginTurn1(fresh(), { locationId: "loc-salt-market" })
    const r = answerHook(t1.memory, "heart")
    expect(r.lines).toEqual([AUTHORED_SIGN_LIST_OPENING])
    expect(readHookState(r.memory)?.currentLocationId).toBe(DOCKS)
    expect(readHookState(r.memory)?.ferryUsed).toBe(false)
    expect(questRow(r.memory)?.currentStepIds).toEqual(["sign_list"])
  })

  for (const choice of ["wit", "risk"] as const) {
    it(choice + " leaves the quest offered and changes nothing else", () => {
      const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
      const before = readHookState(t1.memory)!
      const r = answerHook(t1.memory, choice)
      expect(r.ok).toBe(true)
      const after = readHookState(r.memory)!
      expect(questRow(r.memory)?.status).toBe("available")
      expect(after.currentLocationId).toBe(before.currentLocationId)
      expect(after.ferryUsed).toBe(false)
      expect(readQuestFlags(r.memory)).toEqual(readQuestFlags(t1.memory))
      expect((r.memory as { npcs?: unknown }).npcs).toEqual([])
      expect(currentView(r.memory)?.hookShown).toBe(false)
    })
  }

  it("after heart, the ferry is spent and a second ferry attempt is refused", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const r = answerHook(t1.memory, "heart")
    const again = requestHookFerryAgain(r.memory)
    expect(again.ok).toBe(false)
    expect(again.reason).toBe("ferry spent: already carried you to the Docks")
    expect(answerHook(r.memory, "heart").ok).toBe(false)
    expect(readHookState(again.memory)?.currentLocationId).toBe(DOCKS)
  })

  it("G1 stays locked both ways, including after the ferry", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const r = answerHook(t1.memory, "heart")
    expect(tryTravel(t1.memory, LANTERN_BRIDGE, DOCKS).ok).toBe(false)
    expect(tryTravel(r.memory, DOCKS, LANTERN_BRIDGE).ok).toBe(false)
    expect(tryTravel(r.memory, LANTERN_BRIDGE, DOCKS).ok).toBe(false)
    expect(tryTravel({ questFlags: ["chapter_2_complete"] }, DOCKS, LANTERN_BRIDGE).ok).toBe(true)
  })

  // Hand-set test coverage only: no live start reaches loc-salt-market today.
  it("deferred hook from a Harbor non-Docks start: arriving at the Docks starts sign-list", () => {
    const t1 = beginTurn1(fresh(), { locationId: "loc-salt-market" })
    const w = answerHook(t1.memory, "wit")
    const a = arriveAtDocks(w.memory)
    expect(a.ok).toBe(true)
    expect(questRow(a.memory)?.currentStepIds).toEqual(["sign_list"])
  })

  it("state survives save, serialize and reload", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const r = answerHook(t1.memory, "heart")
    const loaded = reloadMemory(serializeMemory(r.memory))
    expect(loaded).toEqual(r.memory)
    const resumed = beginTurn1(loaded, { locationId: LANTERN_BRIDGE })
    expect(resumed.view.hookShown).toBe(false)
    expect(readHookState(resumed.memory)?.ferryUsed).toBe(true)
    expect(questRow(resumed.memory)?.currentStepIds).toEqual(["sign_list"])
    expect(requestHookFerryAgain(resumed.memory).ok).toBe(false)
    // unanswered hook is still offered after reload
    const pending = reloadMemory(serializeMemory(t1.memory))
    expect(beginTurn1(pending, { locationId: LANTERN_BRIDGE }).view.hookShown).toBe(true)
  })

  it("seeded #218 starts are walkable candidates, repeat by seed, and never hidden scenes", () => {
    const regions = new Set<string>()
    for (let seed = 1; seed <= 60; seed++) {
      const s = seededStart(seed)
      regions.add(s.regionId)
      expect(isSpawnCandidate(s.regionId, s.tileX, s.tileY)).toBe(true)
      expect(HIDDEN_SCENES as readonly string[]).not.toContain(s.locationId)
      expect(seededStart(seed)).toEqual(s)
      const { view } = beginTurn1(fresh(), { locationId: s.locationId, tile: s })
      expect(view.hookShown).toBe(s.regionId === "rivervale")
    }
    expect([...regions].sort()).toEqual(["harbor_estuary", "rivervale"])
  })

  it("hidden scenes are outside the start pool and show no hook", () => {
    for (const h of HIDDEN_SCENES) {
      const { view } = beginTurn1(fresh(), { locationId: h })
      expect(view.hookShown).toBe(false)
    }
  })

  // ---- PROVISIONAL (Leo/Wren, pending Jaden): calls 1-3 ----
  it("call 1: every seeded Harbor start lands on the Docks and plays the authored opening, no hook", () => {
    let harbor = 0
    for (let seed = 1; seed <= 60; seed++) {
      const s = seededStart(seed, "harbor_estuary")
      expect(s.locationId).toBe(DOCKS)
      const { view } = beginTurn1(fresh(), { locationId: s.locationId, tile: s })
      expect(view.hookShown).toBe(false)
      expect(view.startKind).toBe("docks")
      expect(view.lines).toEqual([AUTHORED_SIGN_LIST_OPENING])
      harbor++
    }
    expect(harbor).toBe(60)
  })

  for (const choice of ["wit", "risk"] as const) {
    it("call 2: Rivervale + " + choice + " keeps the ferry offered; a later ferry rides and puts the quest at sign_list", () => {
      const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
      const w = answerHook(t1.memory, choice)
      expect(hookFerryOffer(w.memory).offered).toBe(true)
      // normal travel across G1 is still refused
      expect(tryTravel(w.memory, LANTERN_BRIDGE, DOCKS).ok).toBe(false)
      const f = requestHookFerryAgain(w.memory)
      expect(f.ok).toBe(true)
      expect(f.lines[0]).toBe(FERRY_LINE)
      expect(f.lines[1]).toBe(AUTHORED_SIGN_LIST_OPENING)
      const st = readHookState(f.memory)!
      expect(st.currentLocationId).toBe(DOCKS)
      expect(st.ferryUsed).toBe(true)
      const row = questRow(f.memory)
      expect(row?.status).toBe("active")
      expect(row?.currentStepIds).toEqual(["sign_list"])
      // spent afterwards
      const again = requestHookFerryAgain(f.memory)
      expect(again.ok).toBe(false)
      expect(hookFerryOffer(f.memory).offered).toBe(false)
    })
  }

  it("call 2: Rivervale + risk, save/reload, then the ferry still rides and starts sign_list", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const w = answerHook(t1.memory, "risk")
    const loaded = reloadMemory(serializeMemory(w.memory))
    const resumed = beginTurn1(loaded, { locationId: LANTERN_BRIDGE })
    expect(readHookState(resumed.memory)?.answered).toBe("risk")
    expect(questRow(resumed.memory)?.status).toBe("available")
    expect(hookFerryOffer(resumed.memory).offered).toBe(true)
    const f = requestHookFerryAgain(resumed.memory)
    expect(f.ok).toBe(true)
    expect(readHookState(f.memory)?.currentLocationId).toBe(DOCKS)
    expect(questRow(f.memory)?.currentStepIds).toEqual(["sign_list"])
    const reloaded = reloadMemory(serializeMemory(f.memory))
    expect(requestHookFerryAgain(reloaded).ok).toBe(false)
  })

  it("call 2: a ferry after the quest is accepted is refused", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const w = answerHook(t1.memory, "wit")
    const f = requestHookFerryAgain(w.memory)
    expect(f.ok).toBe(true)
    const after = requestHookFerryAgain(f.memory)
    expect(after.ok).toBe(false)
    expect(questRow(after.memory)?.currentStepIds).toEqual(["sign_list"])
    // accepted while still in Rivervale (ferry never rode): refused as spent
    const accepted = { ...w.memory, questProgress: [{ ...(questRow(w.memory) as object), status: "active", currentStepIds: ["sign_list"] }] }
    expect(readHookState(accepted)?.ferryUsed).toBe(false)
    const r = requestHookFerryAgain(accepted)
    expect(r.ok).toBe(false)
    expect(r.reason).toBe("ferry spent: main quest already accepted")
    expect(readHookState(r.memory)?.currentLocationId).toBe(LANTERN_BRIDGE)
  })

  it("call 2: the ferry is not offered before the turn-1 hook is answered", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    expect(hookFerryOffer(t1.memory).offered).toBe(false)
    expect(requestHookFerryAgain(t1.memory).ok).toBe(false)
  })

  it("call 2: a Rivervale player who deferred cannot walk G1 later; no Chapter 2 deferral", () => {
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    const w = answerHook(t1.memory, "wit")
    const a = arriveAtDocks(w.memory)
    expect(a.ok).toBe(false)
    expect(questRow(a.memory)?.status).toBe("available")
  })

  it("call 3: G1 lock is authored in content as lockedUntil chapter_2_complete and drives Rivervale -> Docks", () => {
    expect(authoredLock(LANTERN_BRIDGE, DOCKS)).toBe("chapter_2_complete")
    expect(authoredLock(DOCKS, LANTERN_BRIDGE)).toBe(null)
    const t1 = beginTurn1(fresh(), { locationId: LANTERN_BRIDGE })
    expect(tryTravel(t1.memory, LANTERN_BRIDGE, DOCKS)).toEqual({ ok: false, reason: "G1 locked until chapter_2_complete" })
    expect(tryTravel(t1.memory, DOCKS, LANTERN_BRIDGE).ok).toBe(false)
    expect(tryTravel({ questFlags: ["chapter_2_complete"] }, LANTERN_BRIDGE, DOCKS).ok).toBe(true)
    expect(tryTravel({ questFlags: ["chapter_2_complete"] }, DOCKS, LANTERN_BRIDGE).ok).toBe(true)
    // the ferry is the only bypass while locked
    const h = answerHook(t1.memory, "heart")
    expect(h.ok).toBe(true)
    expect(readHookState(h.memory)?.currentLocationId).toBe(DOCKS)
    expect(tryTravel(h.memory, DOCKS, LANTERN_BRIDGE).ok).toBe(false)
  })
})
