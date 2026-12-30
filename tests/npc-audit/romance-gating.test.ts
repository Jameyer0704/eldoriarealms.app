import { describe, expect, it } from "vitest"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { loadAuthoredDialogue } from "@/lib/content/authored"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { castNpcDefinitions } from "@/lib/world/npc-cast"
import { listRomanceCompanions } from "@/lib/game/bonds/companions"
import { beginNpcTalk } from "@/lib/world2d/npc/talk"
import { loadRawDialogue } from "./helpers"

const raw = loadRawDialogue()
const STAGES = ["stranger", "acquaintance", "friend", "spark", "confidant", "beloved"] as const

function memoryAt(npc: string, stage: string) {
  const base: any = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const bump = (n: any) => (n.id === npc ? { ...n, stage, affection: 10, trust: 10 } : n)
  return { ...base, npcs: base.npcs.map(bump), companions: base.companions.map(bump) }
}

describe("romance gating: adults only", () => {
  it("every romanceable cast NPC has a recorded age of at least 18", () => {
    const bad = castNpcDefinitions().filter((d) => d.romanceable && !(typeof d.age === "number" && d.age >= 18))
    expect(bad.map((d) => d.id + " age=" + d.age)).toEqual([])
  })

  it("every slice romance companion is an adult", () => {
    for (const c of listRomanceCompanions()) {
      expect(c.adult).toBe(true)
      expect(c.age).toBeGreaterThanOrEqual(18)
    }
  })

  it("every NPC with romance: dialogue is a romanceable adult in the cast", () => {
    const defs = new Map(castNpcDefinitions().map((d) => [d.id, d]))
    const npcs = [...new Set(raw.filter((r) => String(r.context).startsWith("romance:")).map((r) => r.npc_id))]
    const bad = npcs.filter((n) => {
      const d = defs.get(authoredNpcId(n))
      return !d || !d.romanceable || !(typeof d.age === "number" && d.age >= 18)
    })
    expect(bad).toEqual([])
  })

  it("every NPC with mature dialogue is a romanceable adult in the cast", () => {
    const defs = new Map(castNpcDefinitions().map((d) => [d.id, d]))
    const npcs = [...new Set(raw.filter((r) => r.rating === "mature").map((r) => r.npc_id))]
    const bad = npcs.filter((n) => {
      const d = defs.get(authoredNpcId(n))
      return !d || !d.romanceable || !(typeof d.age === "number" && d.age >= 18)
    })
    expect(bad).toEqual([])
  })

  it("world2d talk payload marks romanceable only for adult cast leads", () => {
    const defs = castNpcDefinitions()
    for (const d of defs) {
      const { context } = beginNpcTalk({ npcId: d.id, mapId: "m", locationId: "loc-lantern-bridge", memory: { npcs: [], companions: [] } })
      if (context.romanceable) expect(typeof d.age === "number" && d.age >= 18, d.id).toBe(true)
      expect(context.mature).toBe(false)
    }
  })
})

describe("main game stays PG-13 when Mature Mode is off", () => {
  const pack = loadQuestPack()
  const recs = loadAuthoredDialogue()
  const byId = new Map(recs.map((r) => [r.id, r]))

  function sweep(matureMode: boolean) {
    const offered = new Set<string>()
    const npcs = [...new Set(recs.map((r) => authoredNpcId(r.npc_id)))]
    const contexts = [...new Set(recs.map((r) => r.context))]
    const approved = new Set(recs.map((r) => r.id))
    for (const npc of npcs) {
      const mine = contexts.filter((c) => recs.some((r) => authoredNpcId(r.npc_id) === npc && r.context === c))
      for (const stage of STAGES) {
        const memory = memoryAt(npc, stage)
        for (const context of mine)
          for (const initiatedOrAccepted of [false, true])
            for (const o of pack.dialogueFor({ memory, npcId: npc, presentNpcIds: [npc], context, initiatedOrAccepted, matureMode, approvedMatureIds: approved }))
              offered.add(o.id)
      }
    }
    return offered
  }

  it("no mature-rated record is offered with Mature Mode off, even with approval and consent", () => {
    const off = sweep(false)
    const mature = [...off].filter((id) => byId.get(id)?.rating === "mature")
    expect(mature).toEqual([])
    expect(off.size).toBeGreaterThan(0)
  }, 120000)

  it("mature records are reachable only when Mature Mode is on and approved (gate is not vacuous)", () => {
    const on = sweep(true)
    expect([...on].filter((id) => byId.get(id)?.rating === "mature").length).toBeGreaterThan(0)
  }, 120000)

  it("romance: dialogue is not offered unless the player initiated or accepted", () => {
    const memory = memoryAt("kael_rivervale", "beloved")
    const contexts = [...new Set(recs.filter((r) => authoredNpcId(r.npc_id) === "kael_rivervale" && r.context.startsWith("romance:")).map((r) => r.context))]
    expect(contexts.length).toBeGreaterThan(0)
    for (const context of contexts) {
      const out = pack.dialogueFor({ memory, npcId: "kael_rivervale", presentNpcIds: [npcKael()], context, initiatedOrAccepted: false, matureMode: false })
      expect(out, context).toEqual([])
    }
  })

  it("romance: dialogue is not offered to an NPC marked not romanceable", () => {
    const memory: any = memoryAt("kael_rivervale", "beloved")
    memory.npcs = memory.npcs.map((n: any) => (n.id === "kael_rivervale" ? { ...n, romanceable: false } : n))
    const contexts = [...new Set(recs.filter((r) => authoredNpcId(r.npc_id) === "kael_rivervale" && r.context.startsWith("romance:")).map((r) => r.context))]
    for (const context of contexts) {
      expect(pack.dialogueFor({ memory, npcId: "kael_rivervale", presentNpcIds: ["kael_rivervale"], context, initiatedOrAccepted: true, matureMode: false })).toEqual([])
    }
  })

  it("no dialogue is offered for an NPC that is not present", () => {
    const memory = memoryAt("ysra_venn", "friend")
    expect(pack.dialogueFor({ memory, npcId: "ysra_venn", presentNpcIds: [], context: "greeting", matureMode: false })).toEqual([])
  })

  it("unknown NPC id yields no dialogue", () => {
    const memory = memoryAt("ysra_venn", "friend")
    expect(pack.dialogueFor({ memory, npcId: "nobody-xyz", presentNpcIds: ["nobody-xyz"], context: "greeting", matureMode: false })).toEqual([])
  })

  it.fails("spawned Harbor NPCs with authored dialogue (corwin-tamsell, nyx-arden, dame-ilsa-brennick) can be offered that dialogue", () => {
    const unreachable: string[] = []
    for (const npc of ["corwin-tamsell", "nyx-arden", "dame-ilsa-brennick"]) {
      const id = authoredNpcId(npc)
      const memory = memoryAt(id, "stranger")
      const out = pack.dialogueFor({ memory, npcId: npc, presentNpcIds: [npc, id], context: "idle", matureMode: false })
      if (out.length === 0) unreachable.push(npc)
    }
    expect(unreachable).toEqual([])
  })
})

function npcKael() {
  return "kael_rivervale"
}
