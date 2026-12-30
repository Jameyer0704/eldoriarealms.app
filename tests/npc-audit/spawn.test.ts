import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { npcSheetKeyFor, NPC_SHEET_FILES, npcIdleTextureKey, npcWalkTextureKey } from "@/lib/world2d/npc/sprites"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { commitNpcTalk } from "@/lib/world2d/npc/talk"
import { initialNpcStates } from "@/lib/world/npc-cast"
import { mockScene, loadMap, loadRawKind, ROOT } from "./helpers"

const HARBOR = "public/world/maps/harbor_estuary.tmj"
const RIVERVALE = "public/world/maps/rivervale.tmj"

describe("world2d NPC spawns", () => {
  it("spawns every Harbor map NPC once, each with a dedicated sheet that exists on disk", () => {
    const { handle } = spawnMapSafe(HARBOR)
    const ids = handle.actors.map((a) => a.npcId)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(
      expect.arrayContaining(["ysra-venn", "orren-vale", "miri-lark", "cael-maren", "nerissa-tide"]),
    )
    for (const a of handle.actors) {
      const sheet = npcSheetKeyFor(a.npcId, a.spawn.sprite)
      expect(sheet, a.npcId).not.toBeNull()
      const files = NPC_SHEET_FILES[sheet!]
      expect(files, a.npcId).toBeTruthy()
    }
  })

  it("spawns the six Rivervale slice NPCs with sheets", () => {
    const { handle } = spawnMapSafe(RIVERVALE)
    expect(handle.actors.map((a) => a.npcId).sort()).toEqual(
      ["gran-hesk", "isyra-vale", "kael-thornmantle", "prior-aldrin", "seraphine-dumont", "tomas-briar"].sort(),
    )
    for (const a of handle.actors) expect(npcSheetKeyFor(a.npcId, a.spawn.sprite), a.npcId).not.toBeNull()
  })

  it("every sheet file referenced by the NPC sheet table exists under public/", () => {
    const missing: string[] = []
    for (const [sheet, files] of Object.entries(NPC_SHEET_FILES)) {
      for (const f of [files.walk, files.idle]) {
        const candidates = [
          "public/world/sprites/npc/" + f,
          "public/world/sprites/v1.3/" + f,
          "public/world/sprites/v1.4/" + f,
        ]
        if (!candidates.some((c) => fs.existsSync(path.join(ROOT, c)))) missing.push(sheet + ":" + f)
      }
    }
    expect(missing).toEqual([])
  })

  it("spawn areas reference real authored locations", () => {
    const locs = new Set(loadRawKind("locations").map((l) => l.id))
    for (const rel of [HARBOR, RIVERVALE]) {
      const map = loadMap(rel)
      for (const s of parseNpcSpawns(map, undefined)) {
        if (s.area) expect(locs.has(s.area), rel + " " + s.npcId + " " + s.area).toBe(true)
      }
    }
  })

  it("nearest() returns the NPC in talk range and a talk context for that NPC", () => {
    const { handle } = spawnMapSafe(HARBOR)
    const ysra = handle.actors.find((a) => a.npcId === "ysra-venn")!
    const near = handle.nearest({ x: ysra.x + 8, y: ysra.y }, 48)
    expect(near?.npcId).toBe("ysra-venn")
    expect(near?.context?.name).toBe("Ysra Venn")
    expect(handle.nearest({ x: -5000, y: -5000 }, 48)).toBeNull()
  })

  it("missing sheet texture falls back to the marker texture instead of crashing", () => {
    const scene = mockScene(["npc-marker"])
    const { handle } = spawnMapSafe(HARBOR, scene)
    expect(handle.actors.length).toBeGreaterThan(0)
    for (const s of scene.created) expect(["npc-marker"]).toContain(s.texture.key)
    expect(() => handle.update(16, { x: 0, y: 0 })).not.toThrow()
  })

  it("uses the idle sheet when the texture is loaded", () => {
    const keys = Object.keys(NPC_SHEET_FILES).flatMap((k) => [npcIdleTextureKey(k as never), npcWalkTextureKey(k as never)])
    const scene = mockScene(["npc-marker", ...keys])
    spawnMapSafe(RIVERVALE, scene)
    for (const s of scene.created) expect(s.texture.key).not.toBe("npc-marker")
  })

  it("an unknown NPC id in a map object still spawns, with no dedicated sheet (marker fallback)", () => {
    const scene = mockScene()
    const map = { tilewidth: 32, width: 16, height: 16, layers: [{ name: "collision", width: 16, height: 16, data: Array(256).fill(0) }] }
    const objects = [{ type: "npc", x: 64, y: 96, properties: [{ name: "npc_id", value: "nobody-xyz" }] }]
    const handle = spawnNpcs(scene as never, map, objects)
    expect(handle.actors.map((a) => a.npcId)).toEqual(["nobody-xyz"])
    expect(npcSheetKeyFor("nobody-xyz", "")).toBeNull()
    expect(scene.created[0]?.texture.key).toBe("npc-marker")
  })

  it.fails("every spawned Harbor/Rivervale NPC resolves to a cast or library identity when talked to", () => {
    const memory = { npcs: initialNpcStates(), companions: [] }
    const unresolved: string[] = []
    for (const rel of [HARBOR, RIVERVALE]) {
      const { handle } = spawnMapSafe(rel)
      for (const a of handle.actors) {
        const ctx = commitNpcTalk({ npcId: a.npcId, mapId: "x", locationId: a.spawn.area ?? "x", memory: structuredClone(memory) })
        if (ctx.role === "local" && ctx.name === a.npcId.replaceAll("-", " ")) unresolved.push(a.npcId)
      }
    }
    expect(unresolved).toEqual([])
  })
})

function spawnMapSafe(rel: string, scene = mockScene()) {
  const map = loadMap(rel)
  return { scene, handle: spawnNpcs(scene as never, map, undefined) }
}
