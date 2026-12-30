import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  collectStrictCrossRefIssues, dialogueBatchSchema, filterByContentRating, loadAuthoredDialogue,
  loadAuthoredItems, loadAuthoredLocations, loadAuthoredQuests, type DialogueRecord,
} from "@/lib/content/authored"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { createDialogueIndex, type DialogueQuery } from "@/lib/game/quests/dialogue"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { applyRomanceDecline } from "@/lib/game/bonds/romance-decline"
import { applyAuthoredBoundary } from "@/lib/game/quests/bond-stage-stub"
import { applyBondEvent } from "@/lib/game/bonds/apply-bond-event"
import { hydrateRelationshipState, serializeRelationshipState } from "@/lib/game/bonds/relationship-save"
import { listRomanceCompanions, assertRomanceCompanionAdult } from "@/lib/game/bonds/companions"
import { applyTalkBondToMemory, beginNpcTalk, commitNpcTalk } from "@/lib/world2d/npc/talk"
import { resolveNpcContentId } from "@/lib/world2d/npc/context"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { castNpcDefinitions } from "@/lib/world/npc-cast"
import { NPCS } from "@/lib/content/npcs"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { resolveNpcSchedule, scheduleHomePx } from "@/lib/world2d/npc/schedule"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { batchFiles, loadMap, loadRawDialogue, loadRawKind, mockScene, readJson, ROOT } from "./helpers"

const fresh = (): any => structuredClone(createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }))
const reload = (m: unknown): any => parseStoryMemory(JSON.parse(JSON.stringify(m)))
const row = (m: any, id: string) => [...m.npcs, ...m.companions].find((n: any) => n.id === id)
const pack = loadQuestPack()
const dialogue = loadAuthoredDialogue()
const cast = new Map(castNpcDefinitions().map((d) => [d.id, d]))
const adultRomance = (id: string) => {
  const d = cast.get(authoredNpcId(id))
  return !!d && d.romanceable === true && typeof d.age === "number" && d.age >= 18
}

describe("each shipped dialogue batch", () => {
  it.each(batchFiles("dialogue"))("%s loads without dropping or changing records", (file) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "npc-audit-"))
    try {
      fs.mkdirSync(path.join(root, "dialogue"))
      fs.copyFileSync(path.join(ROOT, file), path.join(root, "dialogue", path.basename(file)))
      const loaded = loadAuthoredDialogue({ contentRoot: root })
      expect(loaded.length).toBeGreaterThan(0)
      expect(loaded).toEqual(dialogueBatchSchema.parse(readJson(file)))
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })
})

const temps: string[] = []
afterEach(() => {
  for (const t of temps.splice(0)) fs.rmSync(t, { recursive: true, force: true })
})
function fixture(a: unknown, b?: unknown) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "npc-audit-"))
  temps.push(root)
  fs.mkdirSync(path.join(root, "dialogue"))
  fs.writeFileSync(path.join(root, "dialogue", "a.json"), typeof a === "string" ? a : JSON.stringify(a))
  if (b !== undefined) fs.writeFileSync(path.join(root, "dialogue", "b.json"), JSON.stringify(b))
  return root
}
function line(id: string, overrides: Partial<DialogueRecord> = {}): DialogueRecord {
  return { id, npc_id: "kael-thornmantle", context: "greeting", rating: "pg13", lines: [{ speaker: "npc", text: "Good morning." }], ...overrides } as DialogueRecord
}

describe("dialogue loader failures", () => {
  it("names the file containing invalid JSON", () => {
    expect(() => loadAuthoredDialogue({ contentRoot: fixture("{broken") })).toThrow(/Invalid JSON in dialogue batch a.json/)
  })
  it("rejects an invalid batch and a duplicate id across batches", () => {
    expect(() => loadAuthoredDialogue({ contentRoot: fixture([line("valid-id"), { id: "broken" }]) })).toThrow(/Validation failed for dialogue batch a.json/)
    expect(() => loadAuthoredDialogue({ contentRoot: fixture({}) })).toThrow(/Validation failed/)
    expect(() => loadAuthoredDialogue({ contentRoot: fixture([line("same-id")], [line("same-id")]) })).toThrow(/Duplicate dialogue id/)
  })
  it("strict loading accepts shipped cross-references and reports dangling references", () => {
    expect(loadAuthoredDialogue({ strictCrossRefs: true })).toHaveLength(dialogue.length)
    const quests = loadAuthoredQuests()
    const items = loadAuthoredItems()
    const locations = loadAuthoredLocations()
    expect(collectStrictCrossRefIssues({ quests, items, locations, dialogue: [line("orphan", { context: "quest:missing-quest" })] }))
      .toContain('dialogue "orphan" context references missing quest "missing-quest"')
    expect(collectStrictCrossRefIssues({
      quests, items, dialogue,
      locations: locations.map((l, i) => i === 0 ? { ...l, connection_ids: ["loc-missing-audit"] } : l),
    }).some((s) => s.includes("loc-missing-audit"))).toBe(true)
  })
})

type Ref = { owner: string; field: string; value: string }
function collectRefs(rows: any[], kind: "npc" | "location"): Ref[] {
  const out: Ref[] = []
  const walk = (v: any, owner: string, field: string) => {
    if (Array.isArray(v)) { for (const x of v) walk(x, owner, field); return }
    if (!v || typeof v !== "object") return
    for (const [k, child] of Object.entries(v)) {
      const match = kind === "npc"
        ? /^(npc_id|npc_ids|.*_npc_id)$/.test(k)
        : /^(location_id|location_ids|connection_ids|parent_id)$/.test(k)
      if (match) {
        for (const x of Array.isArray(child) ? child : [child]) {
          if (typeof x === "string" && x) out.push({ owner, field: field + "." + k, value: x })
        }
      }
      walk(child, owner, field + "." + k)
    }
  }
  for (const r of rows) walk(r, r.id, "")
  return out
}

describe("cross-content references", () => {
  const locations = loadRawKind("locations")
  const quests = loadRawKind("quests")
  const raw = loadRawDialogue()

  it("all location references in dialogue, quests and locations resolve", () => {
    const ids = new Set(locations.map((l) => l.id))
    const refs = collectRefs([...locations, ...quests, ...raw], "location")
    expect(refs.length).toBeGreaterThan(0)
    expect(refs.filter((r) => !ids.has(r.value))).toEqual([])
  })

  it("editorial continuation notes name an existing batch containing the same NPC", () => {
    // continues_from is an editorial note such as "batch-06 sable-marr records", not a record id.
    const notes = raw.filter((r) => r.continues_from)
    expect(notes.length).toBeGreaterThan(0)
    for (const r of notes) {
      const match = /^(batch-\d+) ([a-z0-9-]+) records$/.exec(r.continues_from)
      expect(match, r.id).not.toBeNull()
      const file = batchFiles("dialogue").find((f) => path.basename(f).startsWith(match![1] + "-"))
      expect(file, r.id).toBeDefined()
      expect(match![2]).toBe(r.npc_id)
      expect(readJson(file!).some((d: any) => d.npc_id === r.npc_id), r.id).toBe(true)
    }
  })

  it.fails("every NPC referenced by authored dialogue, quests and locations has a registered identity", () => {
    const known = (id: string) =>
      cast.has(authoredNpcId(id)) || cast.has(resolveNpcContentId(id)) ||
      NPCS.some((n) => n.id === id || n.id === resolveNpcContentId(id) || n.id === authoredNpcId(id))
    const refs = collectRefs([...locations, ...quests, ...raw], "npc")
    const dangling = [...new Set(refs.filter((r) => !known(r.value)).map((r) => r.value))].sort()
    expect(dangling).toEqual([])
  })

  it("spawn quest references point to existing quests on every map", () => {
    const ids = new Set(quests.map((q) => q.id))
    const bad: string[] = []
    for (const f of fs.readdirSync(path.join(ROOT, "public/world/maps")).filter((f) => f.endsWith(".tmj")))
      for (const s of parseNpcSpawns(loadMap("public/world/maps/" + f), undefined))
        if (s.questId && !ids.has(s.questId)) bad.push(f + ":" + s.npcId + " -> " + s.questId)
    expect(bad).toEqual([])
  })

  it("authored location presence has valid time bands and lists its NPCs", () => {
    const bad: string[] = []
    for (const l of locations)
      for (const p of l.npc_presence ?? []) {
        if (!Array.isArray(p.times) || p.times.length === 0 || p.times.some((t: string) => !["dawn", "morning", "afternoon", "dusk", "night"].includes(t)))
          bad.push(l.id + ":" + p.npc_id + " invalid times")
        if (!(l.npc_ids ?? []).includes(p.npc_id)) bad.push(l.id + ":" + p.npc_id + " absent from npc_ids")
      }
    expect(bad).toEqual([])
  })
})

describe("relationship persistence", () => {
  it.each(["ysra-venn", "miri-lark", "orren-vale", "kael-thornmantle", "isyra-vale", "tomas-briar", "seraphine-dumont", "gran-hesk", "prior-aldrin"])(
    "%s retains its own relationship after saving and continues without duplicating rows",
    (id) => {
      const m = fresh()
      const before = m.npcs.length
      const input = { npcId: id, mapId: "rivervale", locationId: "loc-lantern-bridge" }
      commitNpcTalk({ ...input, memory: m })
      const saved = reload(m)
      expect(saved).not.toBeNull()
      const first = beginNpcTalk({ ...input, memory: saved }).context.relationship
      expect(first.affinity).toBe(1)
      commitNpcTalk({ ...input, memory: saved })
      const again = reload(saved)
      expect(beginNpcTalk({ ...input, memory: again }).context.relationship.affinity).toBe(2)
      expect(again.npcs).toHaveLength(before)
    },
  )

  it("positive and negative bond events change the saved meters and later conversation", () => {
    const m = fresh()
    const apply = (kind: "shared_moment" | "promise_broken", memory: any) => {
      const current = beginNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory }).context.relationship
      const bond = applyBondEvent({
        npcId: "kael_rivervale", kind,
        meters: { affinity: current.affinity, trust: current.trust, tension: current.tension },
        stage: current.stage, romanceable: true, day: 1, giftsReceived: [], affinityFromGifts: 0,
      })
      applyTalkBondToMemory(memory, "kael-thornmantle", bond)
    }
    apply("shared_moment", m)
    let saved = reload(m)
    expect(beginNpcTalk({ npcId: "kael_rivervale", mapId: "rivervale", locationId: "x", memory: saved }).context.relationship)
      .toMatchObject({ affinity: 1, trust: 1, tension: 0 })
    apply("promise_broken", saved)
    saved = reload(saved)
    expect(beginNpcTalk({ npcId: "kael_rivervale", mapId: "rivervale", locationId: "x", memory: saved }).context.relationship)
      .toMatchObject({ affinity: 0, trust: 0, tension: 1 })
    expect(row(saved, "tomas_briar").affection).toBe(0)
  })

  it("an unknown bond event leaves memory unchanged", () => {
    const m = fresh()
    const before = structuredClone(m)
    const bond = applyBondEvent({
      npcId: "kael_rivervale", kind: "unknown-event" as never,
      meters: { affinity: 0, trust: 0, tension: 0 }, stage: "stranger",
      romanceable: true, day: 1, giftsReceived: [], affinityFromGifts: 0,
    })
    expect(bond.applied).toBe(false)
    applyTalkBondToMemory(m, "kael-thornmantle", bond)
    expect(m).toEqual(before)
  })

  it("relationship save round-trips, clamps invalid meters and rejects incompatible versions", () => {
    const saved = serializeRelationshipState({ clockDay: 3, companions: [{
      npcId: "kael_rivervale", affinity: 4, approval: 4, trust: 3, tension: 1, stage: "friend",
      giftsReceived: ["flower"], milestonesUnlocked: [], following: true, recruited: true,
    }] })
    expect(hydrateRelationshipState(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
    expect(hydrateRelationshipState({ ...saved, version: 99 }).companions).toEqual([])
    expect(hydrateRelationshipState(null).companions).toEqual([])
    const cleaned = hydrateRelationshipState({ version: 1, clockDay: 2, companions: [
      null, { npcId: "" }, { npcId: "kael_rivervale", affinity: 99, trust: -5, tension: NaN, stage: "invalid" },
    ] })
    expect(cleaned.companions).toHaveLength(1)
    expect(cleaned.companions[0]).toMatchObject({ affinity: 10, trust: 0, tension: 0, stage: "stranger" })
    expect(hydrateRelationshipState({ version: 1, companions: [{ npcId: "x", affinity: -99 }] }).companions[0].affinity).toBe(-3)
  })

  it("rejects corrupt or unsupported story memory on reload", () => {
    for (const bad of [null, undefined, "broken", {}, { version: 99, npcs: [] }, { version: 1, npcs: null }])
      expect(parseStoryMemory(bad)).toBeNull()
  })
})

function query(memory: any, overrides: Partial<DialogueQuery> = {}): DialogueQuery {
  return {
    memory, npcId: "kael-thornmantle", presentNpcIds: ["kael-thornmantle"],
    context: "greeting", initiatedOrAccepted: true, ...overrides,
  }
}
const index = (records: DialogueRecord[]) => createDialogueIndex(records, pack.defById)

describe("dialogue choices, conditions and reload", () => {
  const source = line("audit-start", { lines: [{ speaker: "npc", text: "Shall we look at the bridge?", choices: [
    { text: "Yes", next_id: "audit-reply" },
    { text: "Talk as friends", next_id: "audit-friend", intent: "friendship" },
  ] }] } as Partial<DialogueRecord>)
  const reply = line("audit-reply")
  const friend = line("audit-friend")

  it("reloading mid-conversation on a fresh runtime restores clock, position and relationship", () => {
    const m: any = fresh()
    m.clock = { day: 2, time: "night" }
    const scene: any = mockScene()
    scene.storyMemory = m
    const map = loadMap("public/world/maps/rivervale.tmj")
    const first = spawnNpcs(scene, map, undefined)
    const kael = first.actors.find((a) => a.npcId === "kael-thornmantle")!
    commitNpcTalk({ npcId: kael.npcId, mapId: "rivervale", locationId: "loc-tarnished-flagon", memory: m })
    const tree = index([source, reply, friend])
    expect(tree.dialogueFor(query(m)).map((r) => r.id)).toEqual(["audit-start"])
    const chosen = tree.chooseDialogue({ ...query(m), recordId: "audit-start", nextId: "audit-reply" })!
    expect(chosen.reply.id).toBe("audit-reply")
    expect(m.dialogueChoices).toBeUndefined()

    const restored = reload(chosen.memory)
    const nextScene: any = mockScene()
    nextScene.storyMemory = restored
    const second = spawnNpcs(nextScene, map, undefined)
    const again = second.actors.find((a) => a.npcId === "kael-thornmantle")!
    expect({ x: again.x, y: again.y }).toEqual(scheduleHomePx(resolveNpcSchedule("kael-thornmantle", { day: 2, time: "night" })))
    expect(second.nearest({ x: again.x, y: again.y }, 8)?.context?.relationship?.affinity).toBe(1)
    const newTree = index([source, reply, friend])
    expect(newTree.dialogueFor(query(restored)).map((r) => r.id)).toEqual(["audit-reply"])
    expect(newTree.chooseDialogue({ ...query(restored), recordId: "audit-start", nextId: "audit-reply" })).toBeUndefined()
  })

  it("rejects unknown records, unknown choices and choices skipped ahead without changing memory", () => {
    const m = fresh()
    const before = structuredClone(m)
    const tree = index([source, reply, friend])
    for (const [recordId, nextId] of [
      ["missing", "audit-reply"], ["audit-start", "missing"], ["audit-reply", "audit-start"],
    ]) expect(tree.chooseDialogue({ ...query(m), recordId, nextId })).toBeUndefined()
    expect(tree.chooseDialogue({ ...query(m, { npcId: "nobody-xyz", presentNpcIds: ["nobody-xyz"] }), recordId: "audit-start", nextId: "audit-reply" })).toBeUndefined()
    expect(m).toEqual(before)
  })

  it("a declined romance survives reload and blocks subsequent romance", () => {
    const m = fresh()
    Object.assign(row(m, "kael_rivervale"), { stage: "friend", affection: 6, trust: 6 })
    const romance = line("audit-romance", { context: "romance:friend" })
    const tree = index([source, reply, friend, romance])
    const rq = (memory: any) => query(memory, { context: "romance:friend" })
    expect(tree.dialogueFor(rq(m)).map((r) => r.id)).toEqual(["audit-romance"])
    const chosen = tree.chooseDialogue({ ...query(m), recordId: "audit-start", nextId: "audit-friend" })!
    const saved = reload(chosen.memory)
    expect(row(saved, "kael_rivervale").romanceDeclined).toBe(true)
    expect(tree.dialogueFor(rq(saved))).toEqual([])
    // The boundary is specific to the NPC with whom the player spoke.
    expect(row(saved, "isyra_veil").romanceDeclined).not.toBe(true)
  })

  it("a paused romance survives reload", () => {
    const m = fresh()
    Object.assign(row(m, "kael_rivervale"), { stage: "friend" })
    const saved = reload(applyAuthoredBoundary(m, "kael_rivervale", "not_yet"))
    const tree = index([line("audit-romance", { context: "romance:friend" })])
    expect(tree.dialogueFor(query(saved, { context: "romance:friend" }))).toEqual([])
  })

  it("every conditional authored dialogue record requires its location, region and time", () => {
    for (const r of dialogue.filter((d) => d.rating === "pg13")) {
      const c: any = r.conditions ?? {}
      const m = fresh()
      const id = authoredNpcId(r.npc_id)
      if (!row(m, id)) continue
      const q = query(m, { npcId: id, presentNpcIds: [id], context: r.context })
      // Isolate this record from branch prerequisites to test its own conditions.
      const tree = index([r])
      if (c.location_id) expect(tree.dialogueFor({ ...q, locationId: "loc-nowhere-audit" })).toEqual([])
      if (c.region) expect(tree.dialogueFor({ ...q, regionId: "nowhere-audit" })).toEqual([])
      if (c.time) expect(tree.dialogueFor({ ...q, timeOfDay: "never-audit" })).toEqual([])
    }
  })

  it("a PG-13 authored location condition is both satisfied and enforced", () => {
    const r = line("audit-location", { conditions: { location_id: "loc-lantern-bridge", time: "night" } as any })
    const tree = index([r])
    const m = fresh()
    expect(tree.dialogueFor(query(m, { locationId: "loc-lantern-bridge", timeOfDay: "night" })).map((x) => x.id)).toEqual(["audit-location"])
    expect(tree.dialogueFor(query(m, { locationId: "loc-harbor-docks", timeOfDay: "night" }))).toEqual([])
    expect(tree.dialogueFor(query(m, { locationId: "loc-lantern-bridge", timeOfDay: "morning" }))).toEqual([])
    m.world = { ...(m.world ?? {}), deadNpcIds: ["kael_rivervale"] }
    expect(tree.dialogueFor(query(m, { locationId: "loc-lantern-bridge", timeOfDay: "night" }))).toEqual([])
  })
})

describe("adult-only romance and Mature Mode off", () => {
  it("every romantic quest and flirt choice refers to a romanceable adult", () => {
    const romanticQuests = loadRawKind("quests").filter((q) => q.romance_npc_id)
    expect(romanticQuests.length).toBeGreaterThan(0)
    expect(romanticQuests.filter((q) => !adultRomance(q.romance_npc_id)).map((q) => q.id)).toEqual([])
    const flirts = loadRawDialogue().filter((r) => r.lines.some((l: any) => (l.choices ?? []).some((c: any) => c.intent === "flirt")))
    expect(flirts.length).toBeGreaterThan(0)
    expect([...new Set(flirts.filter((r) => !adultRomance(r.npc_id)).map((r) => r.npc_id))]).toEqual([])
  })

  it("every mature record declares minimum age 21 for a confirmed adult NPC", () => {
    const mature = dialogue.filter((r) => r.rating === "mature")
    expect(mature.length).toBeGreaterThan(0)
    const bad = mature.filter((r) => {
      const d = cast.get(authoredNpcId(r.npc_id))
      return r.characters_min_age !== 21 || !adultRomance(r.npc_id) || !(d && typeof d.age === "number" && d.age >= 21)
    })
    expect(bad.map((r) => r.id)).toEqual([])
  })

  it("the companion age assertion rejects underage or non-adult profile metadata", () => {
    const profile = listRomanceCompanions()[0]
    expect(() => assertRomanceCompanionAdult(profile)).not.toThrow()
    expect(() => assertRomanceCompanionAdult({ ...profile, age: 16 })).toThrow(/underage/)
    expect(() => assertRomanceCompanionAdult({ ...profile, adult: false } as never)).toThrow(/underage/)
  })

  it("every mature record is withheld by default or when off, directly and through a choice", () => {
    const leaks: string[] = []
    let enabled = 0
    for (const r of dialogue.filter((d) => d.rating === "mature")) {
      const c: any = r.conditions ?? {}
      const id = authoredNpcId(r.npc_id)
      const m = fresh()
      Object.assign(row(m, id), { stage: c.stage ?? "beloved", affection: 10, trust: 10 })
      if (c.memory_flag) m.questFlags = [c.memory_flag]
      const start = line("audit-pg13-start", {
        npc_id: r.npc_id, context: r.context,
        lines: [{ speaker: "npc", text: "Continue?", choices: [{ text: "Continue", next_id: r.id }] }],
      } as Partial<DialogueRecord>)
      const questId = r.context.startsWith("quest:") ? r.context.slice(6) : null
      if (questId) m.quests = [{ id: pack.defById(questId)?.id ?? questId, status: "active", currentStepIds: c.quest_step ? [c.quest_step.replaceAll("-", "_")] : [] }]
      const q: DialogueQuery = {
        memory: m, npcId: id, presentNpcIds: [id], context: r.context,
        initiatedOrAccepted: true, approvedMatureIds: new Set([r.id]),
        locationId: c.location_id, regionId: c.region, timeOfDay: c.time, giftTaste: c.gift_taste,
      }
      const direct = index([r])
      const branch = index([start, r])
      for (const mode of [undefined, false]) {
        const off = { ...q, matureMode: mode }
        if (direct.dialogueFor(off).length) leaks.push(r.id + ":direct")
        if (branch.chooseDialogue({ ...off, recordId: start.id, nextId: r.id })) leaks.push(r.id + ":choice")
      }
      if (direct.dialogueFor({ ...q, matureMode: true, approvedMatureIds: new Set() }).length) leaks.push(r.id + ":unapproved")
      if (direct.dialogueFor({ ...q, matureMode: true, initiatedOrAccepted: false }).length) leaks.push(r.id + ":consent")
      if (direct.dialogueFor({ ...q, matureMode: true }).length) enabled++
      const declined = reload(applyRomanceDecline(m, id))
      if (direct.dialogueFor({ ...q, memory: declined, matureMode: true }).length) leaks.push(r.id + ":declined")
    }
    expect(leaks).toEqual([])
    expect(enabled).toBeGreaterThan(0)
  })

  it("PG-13 loader filter removes all mature records and retains all PG-13 records", () => {
    const filtered = filterByContentRating(dialogue, false)
    expect(filtered.map((r) => r.id)).toEqual(dialogue.filter((r) => r.rating === "pg13").map((r) => r.id))
    expect(filterByContentRating(dialogue, true)).toHaveLength(dialogue.length)
  })

  it("authored PG-13 fallbacks resolve to PG-13 text for the same NPC", () => {
    const byId = new Map(dialogue.map((r) => [r.id, r]))
    const bad: string[] = []
    for (const r of dialogue.filter((d) => d.rating === "mature")) {
      if (r.pg13_base && typeof r.pg13_base === "object") {
        const base: any = r.pg13_base
        if (base.rating !== "pg13" || typeof base.text !== "string" || !base.text.trim()) bad.push(r.id)
      }
      for (const fallback of [r.pg13_fallback_id, typeof r.pg13_base === "string" ? r.pg13_base : undefined]) {
        if (!fallback) continue
        const f = byId.get(fallback)
        if (!f || f.rating !== "pg13" || authoredNpcId(f.npc_id) !== authoredNpcId(r.npc_id)) bad.push(r.id + " -> " + fallback)
      }
    }
    expect(bad).toEqual([])
  })

  it("every spawned NPC's world talk payload is non-mature, and unknown NPCs are not romanceable", () => {
    const m = fresh()
    let count = 0
    for (const f of fs.readdirSync(path.join(ROOT, "public/world/maps")).filter((f) => f.endsWith(".tmj"))) {
      for (const s of parseNpcSpawns(loadMap("public/world/maps/" + f), undefined)) {
        const { context } = beginNpcTalk({ npcId: s.npcId, mapId: f, locationId: s.area ?? "", memory: m })
        expect(context.mature, s.npcId).toBe(false)
        if (context.romanceable) {
          const id = resolveNpcContentId(canonicalNpcId(s.npcId))
          expect(adultRomance(id) || adultRomance(s.npcId), s.npcId).toBe(true)
          expect(context.age, s.npcId).toBeGreaterThanOrEqual(18)
        }
        count++
      }
    }
    expect(count).toBeGreaterThan(0)
    for (const id of ["nobody-xyz", ""]) {
      const memory = fresh()
      const result = commitNpcTalk({ npcId: id, mapId: "rivervale", locationId: "loc-nowhere-audit", memory })
      expect(result.romanceable, id).toBe(false)
      expect(result.mature, id).toBe(false)
    }
  })

  it.fails.each(["constructor", "__proto__"])("unknown NPC id %s does not throw in world talk", (id) => {
    const { context } = beginNpcTalk({ npcId: id, mapId: "rivervale", locationId: "loc-nowhere-audit", memory: fresh() })
    expect(context.romanceable).toBe(false)
    expect(context.mature).toBe(false)
  })
})
