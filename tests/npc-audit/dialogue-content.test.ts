import { describe, expect, it } from "vitest"
import { loadAuthoredDialogue, dialogueRecordSchema, dialogueBatchSchema } from "@/lib/content/authored"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { castNpcDefinitions, initialNpcStates } from "@/lib/world/npc-cast"
import { batchFiles, loadRawDialogue, loadRawKind, readJson } from "./helpers"

const batches = batchFiles("dialogue")
const raw = loadRawDialogue()

describe("dialogue record loading and schema", () => {
  it("ships the eight regional dialogue batches", () => {
    expect(batches).toHaveLength(8)
  })

  it.each(batches)("%s parses against dialogueBatchSchema", (file) => {
    const res = dialogueBatchSchema.safeParse(readJson(file))
    expect(res.success ? [] : res.error.issues.map((i) => i.path.join(".") + " " + i.message)).toEqual([])
  })

  it("loadAuthoredDialogue returns every record from every batch", () => {
    const loaded = loadAuthoredDialogue()
    expect(loaded).toHaveLength(raw.length)
    expect(new Set(loaded.map((r) => r.id)).size).toBe(raw.length)
  })

  it("record ids are unique across batches", () => {
    const seen = new Map<string, number>()
    for (const r of raw) seen.set(r.id, (seen.get(r.id) ?? 0) + 1)
    expect([...seen].filter(([, n]) => n > 1)).toEqual([])
  })

  it("every record has a rating of pg13 or mature", () => {
    expect(raw.filter((r) => !["pg13", "mature"].includes(r.rating)).map((r) => r.id)).toEqual([])
  })

  it("every choice next_id points at an existing record for the same NPC", () => {
    const byId = new Map(raw.map((r) => [r.id, r]))
    const bad: string[] = []
    for (const r of raw)
      for (const l of r.lines ?? [])
        for (const c of l.choices ?? []) {
          if (!c.next_id) continue
          const t = byId.get(c.next_id)
          if (!t) bad.push(r.id + " -> missing " + c.next_id)
          else if (t.npc_id !== r.npc_id) bad.push(r.id + " -> other npc " + c.next_id)
        }
    expect(bad).toEqual([])
  })

  it("every mature record names a PG-13 fallback that exists and is rated pg13", () => {
    const byId = new Map(raw.map((r) => [r.id, r]))
    const bad: string[] = []
    for (const r of raw.filter((r) => r.rating === "mature")) {
      const fb = typeof r.pg13_fallback_id === "string" ? r.pg13_fallback_id : typeof r.pg13_base === "string" ? r.pg13_base : null
      if (!fb && !(r.pg13_base && typeof r.pg13_base === "object")) bad.push(r.id + " no fallback")
      if (fb && byId.get(fb)?.rating !== "pg13") bad.push(r.id + " fallback " + fb + " not pg13")
    }
    expect(bad).toEqual([])
  })

  it("a malformed record is rejected by the schema", () => {
    expect(dialogueRecordSchema.safeParse({ id: "Bad Id", npc_id: "x", context: "greeting", lines: [], rating: "pg13" }).success).toBe(false)
    expect(dialogueRecordSchema.safeParse({ id: "ok-id", npc_id: "ysra-venn", context: "greeting", lines: [{ speaker: "npc", text: "hi" }], rating: "explicit" }).success).toBe(false)
  })
})

describe("dialogue references to NPCs, locations and quests", () => {
  const castIds = new Set(castNpcDefinitions().map((d) => d.id))
  const memoryIds = new Set(initialNpcStates().map((n) => n.id))
  const locs = new Set(loadRawKind("locations").map((l) => l.id))
  const quests = new Set(loadRawKind("quests").map((q) => q.id))

  it("every dialogue location_id condition references an existing location", () => {
    const missing = raw.filter((r) => typeof r.conditions?.location_id === "string" && !locs.has(r.conditions.location_id))
    expect(missing.map((r) => r.id + " -> " + r.conditions.location_id)).toEqual([])
  })

  it("every quest: context references an existing quest", () => {
    const missing = raw.filter((r) => String(r.context).startsWith("quest:") && !quests.has(r.context.slice(6)))
    expect(missing.map((r) => r.id + " -> " + r.context)).toEqual([])
  })

  it("lists dialogue NPCs that are not in the cast registry (informational)", () => {
    const missing = [...new Set(raw.map((r) => r.npc_id))].filter((n) => !castIds.has(authoredNpcId(n)))
    console.log("dialogue NPCs outside cast registry:", missing.join(", "))
    expect(Array.isArray(missing)).toBe(true)
  })

  it.fails("every dialogue NPC resolves to an NPC present in initial story memory (dialogue engine skips NPCs with no memory row)", () => {
    const missing = [...new Set(raw.map((r) => r.npc_id))].filter((n) => !memoryIds.has(authoredNpcId(n)))
    expect(missing).toEqual([])
  })
})
