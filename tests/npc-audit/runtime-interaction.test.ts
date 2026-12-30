import { selectLibraryRows } from "@/lib/game/library-retrieve"
import { castNpcDefinitions } from "@/lib/world/npc-cast"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { resolveNpcSchedule, scheduleHomePx } from "@/lib/world2d/npc/schedule"
import { NPC_SHEET_FILES, npcIdleTextureKey, npcSheetKeyFor, npcSheetUrl, npcWalkTextureKey } from "@/lib/world2d/npc/sprites"
import { createInteractions } from "@/lib/world2d/interact/index"
import { createWorld2dDmHandlers, INTERACT_MISS, submitWorld2dDmTurn } from "@/lib/world2d/interact/index"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import { beginNpcTalk, commitNpcTalk } from "@/lib/world2d/npc/talk"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import type { WorldClock } from "@/lib/game/world-clock"
import { loadMap, mockScene, ROOT } from "./helpers"

const fresh = (): any => structuredClone(createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }))
const reload = (m: unknown): any => parseStoryMemory(JSON.parse(JSON.stringify(m)))
const RIVER = "public/world/maps/rivervale.tmj"
const HARBOR = "public/world/maps/harbor_estuary.tmj"
const maps = fs.readdirSync(path.join(ROOT, "public/world/maps")).filter((f) => f.endsWith(".tmj")).sort()
const morning: WorldClock = { day: 1, time: "morning" }
const night: WorldClock = { day: 1, time: "night" }
const far = { x: -5000, y: -5000 }
const mapFixture = () => ({ tilewidth: 32, width: 16, height: 16, layers: [{ name: "collision", width: 16, height: 16, data: Array(256).fill(0) }] })
const obj = (type: string, id: string | undefined, x = 64, y = 96) => ({
  type, x, y, properties: id ? [{ name: "npc_id", value: id }, { name: "behavior", value: "idle" }] : [],
})

function handlers(memory: any) {
  return {
    onTalk: vi.fn(), onDoor: vi.fn(), onTravel: vi.fn(), onSign: vi.fn(),
    onChest: vi.fn(() => true), onHotspot: vi.fn(),
    storyMemory: memory, mapId: "rivervale", locationId: "loc-lantern-bridge", mobile: false,
  }
}
const row = (m: any, id: string) => [...m.npcs, ...m.companions].find((n: any) => n.id === id)

describe("world2d interaction controller", () => {
  it("shows a talk prompt only in range and commits one conversation with the selected NPC", async () => {
    const memory = fresh()
    const h = handlers(memory)
    const scene = { map: mapFixture() }
    const c = createInteractions(scene as never, [
      obj("npc", "kael-thornmantle", 64, 96),
      obj("npc", "tomas-briar", 400, 96),
    ], h)
    await c.trigger()
    expect(h.onTalk).not.toHaveBeenCalled()
    c.update({ x: 64, y: 96 })
    expect(c.prompt()).toMatchObject({ visible: true, verb: "Talk", kind: "npc", desktopKey: "E" })
    await c.trigger()
    expect(h.onTalk).toHaveBeenCalledTimes(1)
    expect(h.onTalk.mock.calls[0][0]).toMatchObject({ name: "Kael Thornmantle", mature: false })
    expect(row(memory, "kael_rivervale").affection).toBe(1)
    expect(row(memory, "tomas_briar").affection).toBe(0)

    c.update(far)
    expect(c.prompt().visible).toBe(false)
    expect(c.nearest()).toBeNull()
    await c.trigger()
    expect(h.onTalk).toHaveBeenCalledTimes(1)
    expect(row(memory, "kael_rivervale").affection).toBe(1)
  })

  it("talks only after the live runtime actor moves into reach", async () => {
    const memory = fresh()
    const scene: any = mockScene()
    const map = loadMap(RIVER)
    scene.map = map
    scene.storyMemory = memory
    scene.worldClock = morning
    const runtime = spawnNpcs(scene, map, undefined)
    const h = handlers(memory)
    const c = createInteractions(scene, map, h)
    const kael = runtime.actors.find((a) => a.npcId === "kael-thornmantle")!
    const old = { x: kael.x, y: kael.y }
    c.update(old)
    expect(c.nearest()?.npcId).toContain("kael")
    runtime.setClock!(night)
    runtime.update(16, far)
    expect(runtime.nearest(old, 8)).toBeNull()
    const near = runtime.nearest({ x: kael.x, y: kael.y }, 8)
    expect(near?.npcId).toBe("kael-thornmantle")
    c.update(old)
    expect(c.nearest()?.npcId ?? "").not.toContain("kael")
    c.update({ x: kael.x, y: kael.y })
    await c.trigger()
    expect(h.onTalk).toHaveBeenCalledTimes(1)
    expect(h.onTalk.mock.calls[0][0].name).toBe("Kael Thornmantle")
    const saved = reload(memory)
    scene.storyMemory = saved
    expect(runtime.nearest({ x: kael.x, y: kael.y }, 8)?.context?.relationship?.affinity).toBe(1)
  })

  it("supports a quest giver and propagates a rejected talk handler", async () => {
    const memory = fresh()
    const h = handlers(memory)
    h.onTalk.mockRejectedValueOnce(new Error("talk failed"))
    const c = createInteractions({ map: mapFixture() } as never, [obj("quest_giver", "gran-hesk")], h)
    c.update({ x: 64, y: 96 })
    expect(c.prompt().kind).toBe("quest_giver")
    await expect(c.trigger()).rejects.toThrow("talk failed")
    expect(h.onTalk).toHaveBeenCalledTimes(1)
    expect(h.onDoor).not.toHaveBeenCalled()
  })

  it("unknown NPC handoff sends nothing and reports that the person is absent", async () => {
    const submit = vi.fn(async () => {})
    const onMiss = vi.fn()
    const scene = { id: "audit-scene", locationId: "loc-lantern-bridge", hotspots: [] }
    const h = createWorld2dDmHandlers({
      dmCtx: { scene } as never, submit, mapId: "rivervale", memory: fresh(), onMiss,
    })
    const unknown = buildNpcTalkContext({ npcId: "nobody-xyz", mapId: "rivervale", locationId: "loc-lantern-bridge" })
    await h.onTalk({ ...unknown, role: "local", lore: "A passerby." })
    expect(submit).not.toHaveBeenCalled()
    expect(onMiss).toHaveBeenCalledWith(INTERACT_MISS.talk)
    await expect(submitWorld2dDmTurn(async () => { throw new Error("offline") }, null)).resolves.toBe(false)
  })

  it("submits a known NPC turn and reports a failed submission without throwing", async () => {
    const scene: any = { id: "audit-scene", locationId: "loc-lantern-bridge", hotspots: [
      { id: "hs-npc-kael-thornmantle", type: "npc", refId: "kael-thornmantle", label: "Kael" },
    ] }
    const submit = vi.fn(async () => {})
    const ctx = buildNpcTalkContext({ npcId: "kael-thornmantle", mapId: "rivervale", locationId: "loc-lantern-bridge" })
    const h = createWorld2dDmHandlers({ dmCtx: { scene, sessionId: "audit", clientTurn: 1, exploreState: parseExploreState(undefined) }, submit, mapId: "rivervale" } as never)
    await h.onTalk(ctx)
    expect(submit).toHaveBeenCalledTimes(1)
    const failed = vi.fn(async () => { throw new Error("offline") })
    const args = submit.mock.calls[0] as unknown as [never, string]
    await expect(submitWorld2dDmTurn(failed, { request: args[0], hint: args[1] })).resolves.toBe(false)
    expect(failed).toHaveBeenCalledTimes(1)
  })
})

describe("spawn and schedule edge cases", () => {
  function checkMap(file: string) {
    const map = loadMap("public/world/maps/" + file)
    const scene = mockScene()
    const runtime = spawnNpcs(scene as never, map, undefined)
    const ids = runtime.actors.map((a) => a.npcId)
    expect(ids).toEqual(parseNpcSpawns(map, undefined).map((s) => s.npcId))
    expect(new Set(ids).size).toBe(ids.length)
    for (const time of ["dawn", "morning", "afternoon", "dusk", "night"] as const) {
      runtime.setClock!({ day: 2, time })
      runtime.update(100, far)
      for (const a of runtime.actors) {
        expect(a.x, file + " " + a.npcId).toBeGreaterThanOrEqual(0)
        expect(a.y, file + " " + a.npcId).toBeGreaterThanOrEqual(0)
        expect(a.x, file + " " + a.npcId).toBeLessThanOrEqual(map.width * 32)
        expect(a.y, file + " " + a.npcId).toBeLessThanOrEqual(map.height * 32)
        expect((a.sprite as any).x).toBe(a.x)
        expect((a.sprite as any).y).toBe(a.y)
      }
    }
    for (const a of runtime.actors) expect(runtime.nearest({ x: a.x, y: a.y }, 1)).not.toBeNull()
  }
  it.each(maps.filter((f) => f !== "tarnished_flagon.tmj"))("%s spawns unique NPCs inside the map and remains interactable", checkMap)
  // Rivervale overworld schedule coordinates are also applied to this smaller interior.
  it.fails("tarnished_flagon.tmj keeps scheduled NPCs inside the interior at every time", () => checkMap("tarnished_flagon.tmj"))

  it("ignores non-NPC and unidentified objects and merges duplicate spawns", () => {
    const scene = mockScene()
    const objects = [
      obj("sign", "kael-thornmantle"),
      obj("npc", undefined),
      obj("npc", "tomas-briar"),
      obj("quest_giver", "tomas-briar", 200, 200),
    ]
    const runtime = spawnNpcs(scene as never, mapFixture(), objects)
    expect(runtime.actors.map((a) => a.npcId)).toEqual(["tomas-briar"])
    expect(runtime.actors[0].spawn.questGiver).toBe(true)
    expect(scene.created).toHaveLength(1)
    const empty = spawnNpcs(mockScene() as never, mapFixture(), [])
    expect(empty.actors).toEqual([])
    expect(empty.nearest({ x: 0, y: 0 }, 48)).toBeNull()
  })

  it("returns scheduled Rivervale NPCs to their morning homes the next day", () => {
    const scene: any = mockScene()
    scene.worldClock = morning
    const runtime = spawnNpcs(scene, loadMap(RIVER), undefined)
    for (const a of runtime.actors) {
      for (const clock of [night, { day: 2, time: "morning" } as WorldClock]) {
        runtime.setClock!(clock)
        runtime.update(16, far)
        const slot = resolveNpcSchedule(a.npcId, clock)
        expect({ x: a.state.homeX, y: a.state.homeY }, a.npcId + " " + clock.time).toEqual(scheduleHomePx(slot))
      }
    }
    expect(runtime.barkFor!("nobody-xyz")).toBeNull()
  })

  it("a following companion overrides the schedule and a stopped companion resumes it", () => {
    const memory = fresh()
    const kaelMemory = row(memory, "kael_rivervale")
    kaelMemory.following = true
    const scene: any = mockScene()
    scene.worldClock = morning
    scene.storyMemory = memory
    const runtime = spawnNpcs(scene, loadMap(RIVER), undefined)
    const kael = runtime.actors.find((a) => a.npcId === "kael-thornmantle")!
    const player = { x: kael.x + 64, y: kael.y }
    const before = Math.hypot(kael.x - player.x, kael.y - player.y)
    runtime.setClock!(night)
    runtime.update(100, player)
    expect({ x: kael.state.homeX, y: kael.state.homeY }).toEqual(player)
    expect(Math.hypot(kael.x - player.x, kael.y - player.y)).toBeLessThan(before)
    kaelMemory.following = false
    runtime.setClock!({ day: 2, time: "morning" })
    kael.state.x = kael.x = scheduleHomePx(resolveNpcSchedule("kael-thornmantle", night)).x
    kael.state.y = kael.y = scheduleHomePx(resolveNpcSchedule("kael-thornmantle", night)).y
    runtime.update(16, far)
    expect({ x: kael.state.homeX, y: kael.state.homeY }).toEqual(scheduleHomePx(resolveNpcSchedule("kael-thornmantle", morning)))
  })

  it("Harbor NPCs keep their authored spawn homes when the clock changes", () => {
    const scene: any = mockScene()
    const runtime = spawnNpcs(scene, loadMap(HARBOR), undefined)
    const before = runtime.actors.map((a) => [a.npcId, a.state.homeX, a.state.homeY])
    runtime.setClock!(night)
    runtime.update(16, far)
    expect(runtime.actors.map((a) => [a.npcId, a.state.homeX, a.state.homeY])).toEqual(before)
  })
})

describe("sprite loading failures", () => {
  it("every URL the runtime queues for an NPC sheet exists on disk", () => {
    const missing: string[] = []
    for (const files of Object.values(NPC_SHEET_FILES))
      for (const file of [files.idle, files.walk]) {
        const url = npcSheetUrl(file)
        if (!fs.existsSync(path.join(ROOT, "public", url))) missing.push(url)
      }
    expect(missing).toEqual([])
  })

  it("queues missing sheets, skips loaded sheets, and survives a loader that cannot start", () => {
    const scene: any = mockScene()
    const ysra = npcSheetKeyFor("ysra-venn", "")!
    const loaded = npcIdleTextureKey(ysra)
    scene.textures.exists = (key: string) => key === loaded || key === "npc-marker"
    scene.load = {
      spritesheet: vi.fn(),
      start: vi.fn(() => { throw new Error("loader unavailable") }),
      isLoading: () => false,
    }
    let runtime: ReturnType<typeof spawnNpcs> | undefined
    expect(() => { runtime = spawnNpcs(scene, loadMap(HARBOR), undefined) }).not.toThrow()
    const queued = scene.load.spritesheet.mock.calls.map((c: any[]) => c[0])
    expect(queued).not.toContain(loaded)
    expect(queued).toContain(npcWalkTextureKey(ysra))
    expect(new Set(queued).size).toBe(queued.length)
    expect(runtime!.actors.length).toBeGreaterThan(0)
  })

  it("uses the walk sheet if idle is missing, then recovers when sheets arrive", () => {
    const ysra = npcSheetKeyFor("ysra-venn", "")!
    const textures = new Set(["npc-marker", npcWalkTextureKey(ysra)])
    const scene: any = mockScene()
    scene.textures.exists = (key: string) => textures.has(key)
    const runtime = spawnNpcs(scene, mapFixture(), [obj("npc", "ysra-venn", 160, 160), obj("npc", "orren-vale", 320, 320)])
    const a = runtime.actors[0]
    const b = runtime.actors[1]
    expect((a.sprite as any).texture.key).toBe(npcWalkTextureKey(ysra))
    expect((b.sprite as any).texture.key).toBe("npc-marker")
    expect(runtime.nearest({ x: b.x, y: b.y }, 48)?.npcId).toBe("orren-vale")
    textures.add(npcIdleTextureKey(ysra))
    const orren = npcSheetKeyFor("orren-vale", "")!
    textures.add(npcIdleTextureKey(orren))
    runtime.update(16, far)
    expect((a.sprite as any).texture.key).toBe(npcIdleTextureKey(ysra))
    expect((b.sprite as any).texture.key).toBe(npcIdleTextureKey(orren))
  })

  it("with neither sheet nor marker, spawning and talking do not throw", () => {
    const scene = mockScene([])
    const runtime = spawnNpcs(scene as never, mapFixture(), [obj("npc", "ysra-venn", 160, 160)])
    expect(() => runtime.update(16, far)).not.toThrow()
    const a = runtime.actors[0]
    const hit = runtime.nearest({ x: a.x, y: a.y }, 48)!
    expect(beginNpcTalk({ npcId: hit.npcId, mapId: "harbor_estuary", locationId: "loc-harbor-docks", memory: fresh() }).context.name).toBe("Ysra Venn")
  })
})


describe("NPC library retrieval used by DM context", () => {
  it("retrieves a registered showcase NPC", () => {
    const rows = selectLibraryRows({ heldItemIds: [], knownPowerIds: [], activeQuestId: null, doneObjectiveIds: [], presentNpcIds: ["kael_rivervale"] })
    expect(rows).toHaveLength(1)
  })

  it.fails("retrieves every registered cast NPC without throwing", () => {
    const missing = castNpcDefinitions().filter((d) => {
      try {
        return selectLibraryRows({ heldItemIds: [], knownPowerIds: [], activeQuestId: null, doneObjectiveIds: [], presentNpcIds: [d.id] }).length !== 1
      } catch {
        return true
      }
    }).map((d) => d.id)
    expect(missing).toEqual([])
  })
})
