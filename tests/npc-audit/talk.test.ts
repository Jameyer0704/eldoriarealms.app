import { describe, expect, it } from "vitest"
import { beginNpcTalk, commitNpcTalk } from "@/lib/world2d/npc/talk"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { parseStoryMemory } from "@/lib/game/story-memory"

const fresh = (): any => structuredClone(createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }))
const row = (m: any, id: string) => [...m.npcs, ...m.companions].find((n: any) => n.id === id)

describe("world2d NPC talk", () => {
  it("talking to Kael returns his identity, adult age, romanceable flag and mature:false", () => {
    const { context } = beginNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: fresh() })
    expect(context.name).toBe("Kael Thornmantle")
    expect(context.age).toBe(27)
    expect(context.romanceable).toBe(true)
    expect(context.mature).toBe(false)
    expect(context.locationName).toBe("The Lantern Bridge")
  })

  it("beginNpcTalk does not mutate memory; commitNpcTalk applies the talk bond", () => {
    const m = fresh()
    beginNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: m })
    expect(row(m, "kael_rivervale").affection).toBe(0)
    commitNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: m })
    expect(row(m, "kael_rivervale").affection).toBe(1)
  })

  it("resolves kebab map ids and canon ids to the same relationship row", () => {
    const m = fresh()
    commitNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: m })
    const again = beginNpcTalk({ npcId: "kael_rivervale", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: m })
    expect(again.context.relationship.affinity).toBe(1)
    expect(m.npcs.filter((n: any) => /kael/.test(n.id))).toHaveLength(1)
  })

  it("non-romance NPCs (Gran Hesk, Prior Aldrin) are never romanceable in the talk payload", () => {
    for (const id of ["gran-hesk", "prior-aldrin"]) {
      const ctx = commitNpcTalk({ npcId: id, mapId: "rivervale", locationId: "loc-tarnished-flagon", memory: fresh() })
      expect(ctx.romanceable, id).toBe(false)
      expect(ctx.mature, id).toBe(false)
    }
  })

  it("relationship change survives a JSON save/reload of story memory", () => {
    const m = fresh()
    commitNpcTalk({ npcId: "isyra-vale", mapId: "rivervale", locationId: "loc-hesk-orchard", memory: m })
    const before = row(m, "isyra_veil").affection
    expect(before).toBe(1)
    const reloaded: any = parseStoryMemory(JSON.parse(JSON.stringify(m)))
    expect(reloaded).not.toBeNull()
    expect(row(reloaded, "isyra_veil").affection).toBe(before)
    const next = beginNpcTalk({ npcId: "isyra-vale", mapId: "rivervale", locationId: "loc-hesk-orchard", memory: reloaded })
    expect(next.context.relationship.affinity).toBe(before)
  })

  it("talk affinity is capped and does not grow without bound", () => {
    const m = fresh()
    for (let i = 0; i < 30; i++) commitNpcTalk({ npcId: "tomas-briar", mapId: "rivervale", locationId: "loc-hesk-orchard", memory: m })
    expect(row(m, "tomas_briar").affection).toBeLessThanOrEqual(10)
  })

  it("talking to an unknown NPC id does not throw", () => {
    expect(() => commitNpcTalk({ npcId: "nobody-xyz", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: fresh() })).not.toThrow()
  })

  it.fails("talking to an unknown NPC id does not add a phantom NPC row to story memory", () => {
    const m = fresh()
    commitNpcTalk({ npcId: "nobody-xyz", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: m })
    expect(row(m, "nobody-xyz")).toBeUndefined()
  })

  it.fails("a spawned Harbor NPC missing from the cast (mara) resolves to a real name", () => {
    const ctx = commitNpcTalk({ npcId: "mara", mapId: "harbor_estuary", locationId: "loc-moon-garden", memory: fresh() })
    expect(ctx.name).not.toBe("mara")
  })

  it.fails("talking to mara does not add an unregistered NPC row to story memory", () => {
    const m = fresh()
    commitNpcTalk({ npcId: "mara", mapId: "harbor_estuary", locationId: "loc-moon-garden", memory: m })
    expect(row(m, "mara")).toBeUndefined()
  })

  it("talk with no memory object does not throw", () => {
    expect(() => commitNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge" })).not.toThrow()
    expect(() => commitNpcTalk({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge", memory: null })).not.toThrow()
  })

  it.todo("reload mid-conversation: the open dialogue panel is React state only (world-view-2d-inner useState); needs a browser reload test")
  it.todo("world2d talk panel shows bark/lore, not authored dialogue records; authored dialogueFor is not called from world2d (verify wiring end to end)")
})
