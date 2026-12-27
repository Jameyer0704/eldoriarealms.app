import { createHash } from "node:crypto"
import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import {
  NAMED_NPC_IDS,
  NPC_SHEET_FILES,
  SPRITES_V12_NPC_IDS,
  npcAnimationDefs,
  npcIdleUsesGrid,
  npcSheetKeyFor,
  npcSheetUrl,
} from "@/lib/world2d/npc/sprites"
import { parseInteractables } from "@/lib/world2d/interact/objects"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"

const MAPS_V1_CANDIDATES = [
  "/cursor/stores/bot/eldoria/world-art/maps-v1",
  path.join(process.cwd(), "public/world/maps"),
]

/** maps-v1 NPC spawn objects (64px tiles, 64×64 rects, property `npcId`). */
const MAPS_V1_NPC_SPAWNS = [
  { map: "harbor_estuary", name: "ysra-venn", x: 3072, y: 2176 },
  { map: "harbor_estuary", name: "orren-vale", x: 3456, y: 1664 },
  { map: "harbor_estuary", name: "miri-lark", x: 1600, y: 1600 },
  { map: "harbor_estuary", name: "cael-maren", x: 2624, y: 512 },
  { map: "harbor_estuary", name: "mara", x: 4224, y: 896 },
  { map: "harbor_estuary", name: "corwin-tamsell", x: 2496, y: 2048 },
  { map: "harbor_estuary", name: "nerissa-tide", x: 4032, y: 2304 },
  { map: "harbor_estuary", name: "pell-ashby", x: 1088, y: 832 },
  { map: "harbor_estuary", name: "nyx-arden", x: 4864, y: 384 },
  { map: "harbor_estuary", name: "dame-ilsa-brennick", x: 4160, y: 1664 },
  { map: "rivervale", name: "kael-thornmantle", x: 2176, y: 1088 },
  { map: "rivervale", name: "isyra-vale", x: 3584, y: 2816 },
  { map: "rivervale", name: "gran-hesk", x: 3904, y: 1984 },
  { map: "rivervale", name: "prior-aldrin", x: 1152, y: 640 },
  { map: "rivervale", name: "tomas-briar", x: 1792, y: 2816 },
  { map: "rivervale", name: "seraphine-dumont", x: 3456, y: 1088 },
] as const

function mapsV1NpcObject(row: (typeof MAPS_V1_NPC_SPAWNS)[number]) {
  return {
    id: 1,
    name: row.name,
    type: "npc",
    x: row.x,
    y: row.y,
    width: 64,
    height: 64,
    properties: [
      { name: "npcId", value: row.name },
      { name: "area", value: "loc-test" },
    ],
  }
}

function logicalFeet(x: number, y: number) {
  return { x: (x + 32) * 0.5, y: (y + 64) * 0.5 }
}

function readMapsV1(mapId: string): { tilewidth: number; layers: unknown[] } | null {
  for (const root of MAPS_V1_CANDIDATES) {
    const file = path.join(root, `${mapId}.tmj`)
    if (!existsSync(file)) continue
    const data = JSON.parse(readFileSync(file, "utf8")) as {
      tilewidth?: number
      layers?: Array<{ type?: string; objects?: unknown[] }>
    }
    const objects = data.layers?.find((layer) => layer.type === "objectgroup")?.objects ?? []
    if (objects.some((obj) => (obj as { type?: string }).type === "npc")) {
      return { tilewidth: data.tilewidth ?? 64, layers: data.layers ?? [] }
    }
  }
  return null
}

function mockSprite(x: number, y: number) {
  return {
    x,
    y,
    anims: { play() { return this } },
    scene: { anims: { exists: () => true } },
    setScale() { return this },
    setOrigin() { return this },
    setDepth() { return this },
    setPosition(nx: number, ny: number) {
      this.x = nx
      this.y = ny
      return this
    },
  }
}

function mockScene() {
  return {
    add: { sprite: (x: number, y: number) => mockSprite(x, y) },
    textures: { exists: () => false },
    anims: { exists: () => true, create: () => undefined },
  }
}

describe("sprites-v1.2 NPC wiring", () => {
  it("maps every remaining canon id onto a dedicated v1.2 sheet", () => {
    expect(SPRITES_V12_NPC_IDS).toHaveLength(13)
    for (const id of SPRITES_V12_NPC_IDS) {
      const sheet = npcSheetKeyFor(id)
      expect(sheet).toBe(`npc-${id}`)
      expect(npcSheetKeyFor(`hs-npc-${id}`)).toBe(`npc-${id}`)
      expect(npcSheetKeyFor(id.replace(/-/g, "_"))).toBe(`npc-${id}`)
      expect(NPC_SHEET_FILES[sheet!].walk).toBe(`npc-${id}-walk.png`)
      expect(NPC_SHEET_FILES[sheet!].idle).toBe(`npc-${id}-idle.png`)
    }
    expect(npcSheetKeyFor("ysra-venn")).toBe("npc-ysra-venn")
    expect(npcSheetKeyFor("orren-vale")).toBe("npc-orren-vale")
    expect(npcSheetKeyFor("nerissa-tide")).toBe("npc-nerissa-tide")
    expect(npcSheetKeyFor("kael")).toBe("npc-kael-thornmantle")
    expect(npcSheetKeyFor("dame-ilsa")).toBe("npc-dame-ilsa-brennick")
    expect(npcSheetKeyFor("gran-hesk")).toBe("npc-gran-hesk")
  })

  it("uses 4 distinct idle frames per direction on v1.2 sheets", () => {
    const defs = npcAnimationDefs("npc-ysra-venn")
    expect(defs).toHaveLength(8)
    const idleDown = defs.find((row) => row.key === "npc-ysra-venn-idle-down")
    expect(idleDown?.frameRate).toBe(3)
    expect(idleDown?.frames.map((f) => f.frame)).toEqual([0, 1, 2, 3])
    const idleUp = defs.find((row) => row.key === "npc-ysra-venn-idle-up")
    expect(idleUp?.frames.map((f) => f.frame)).toEqual([12, 13, 14, 15])
    expect(npcIdleUsesGrid("npc-gran-hesk")).toBe(true)
    const granIdle = npcAnimationDefs("npc-gran-hesk").find((row) => row.key === "npc-gran-hesk-idle-down")
    expect(granIdle?.frames.map((f) => f.frame)).toEqual([0, 1, 2, 3])
  })

  it("ships every v1.2 walk and idle sheet under 250 KB", () => {
    const dir = path.join(process.cwd(), "public/world/sprites/npc")
    for (const id of SPRITES_V12_NPC_IDS) {
      for (const kind of ["walk", "idle"] as const) {
        const file = path.join(dir, `npc-${id}-${kind}.png`)
        expect(existsSync(file)).toBe(true)
        expect(statSync(file).size).toBeLessThan(250 * 1024)
      }
    }
    const anims = path.join(dir, "sprites-v1.2-anims.json")
    expect(statSync(anims).size).toBeLessThan(250 * 1024)
    const parsed = JSON.parse(readFileSync(anims, "utf8")) as { anims: unknown[] }
    expect(parsed.anims).toHaveLength(104)
  })

  it("parses maps-v1 npcId spawn objects onto logical feet and dedicated sheets", () => {
    const map = { tilewidth: 64, width: 96, height: 54 }
    const objects = MAPS_V1_NPC_SPAWNS.map(mapsV1NpcObject)
    const spawns = parseNpcSpawns(map, objects)
    expect(spawns).toHaveLength(16)
    for (const row of MAPS_V1_NPC_SPAWNS) {
      const spawn = spawns.find((item) => item.npcId === row.name)
      expect(spawn).toBeTruthy()
      const feet = logicalFeet(row.x, row.y)
      expect(spawn?.x).toBe(feet.x)
      expect(spawn?.y).toBe(feet.y)
      expect(spawn?.behavior).toBe("wander")
      expect(npcSheetKeyFor(spawn!.npcId, spawn!.sprite)).toBe(`npc-${row.name}`)
    }
    const interact = parseInteractables(map, objects)
    expect(interact.filter((item) => item.kind === "npc")).toHaveLength(16)
    expect(interact.find((item) => item.npcId === "kael-thornmantle")?.hotspotId).toBe(
      "hs-npc-kael-thornmantle",
    )
  })

  it("reads NPC spawns from a maps-v1 objects layer when the host passes the tmj", () => {
    const harbor = readMapsV1("harbor_estuary")
    const rivervale = readMapsV1("rivervale")
    if (!harbor || !rivervale) return
    const harborSpawns = parseNpcSpawns(harbor, harbor)
    const riverSpawns = parseNpcSpawns(rivervale, rivervale)
    const ids = [...harborSpawns, ...riverSpawns].map((row) => row.npcId).sort()
    expect(ids).toEqual([...NAMED_NPC_IDS].sort())
    for (const id of SPRITES_V12_NPC_IDS) {
      expect(npcSheetKeyFor(id)).toBe(`npc-${id}`)
    }
    const scene = mockScene()
    const handle = spawnNpcs(scene as never, harbor, harbor)
    expect(handle.actors).toHaveLength(10)
    const ysra = handle.actors.find((row) => row.npcId === "ysra-venn")
    const ysraTile = mapObjectPositions("harbor_estuary").npcs.find((row) => row.npcId === "ysra-venn")
    const ysraFeet = tileCenterPx(ysraTile!.tileX, ysraTile!.tileY)
    expect(ysra?.x).toBe(ysraFeet.x)
    expect(ysra?.y).toBe(ysraFeet.y)
    expect(ysra?.spawn.behavior).toBe("wander")
  })

  it("canonicalizes short art slugs onto maps-v1 canon ids", () => {
    expect(canonicalNpcId("ysra")).toBe("ysra-venn")
    expect(canonicalNpcId("npc-miri-lark")).toBe("miri-lark")
    expect(canonicalNpcId("hs-npc-pell-ashby")).toBe("pell-ashby")
  })

  it("ships the sprites-v1.3 Pell Ashby sheets under 250 KB", () => {
    const dir = path.join(process.cwd(), "public/world/sprites/npc")
    const expected = {
      walk: {
        bytes: 55109,
        sha256: "1ebcf8ad4d02063a2cd804f8dcecd15749302f416f7da069daf187e62d117387",
      },
      idle: {
        bytes: 67366,
        sha256: "6684a1df48afc6e23899be14a17505c8b571dc3ec583cf3760e0a99daf38256b",
      },
    } as const
    for (const kind of ["walk", "idle"] as const) {
      const file = path.join(dir, `npc-pell-ashby-${kind}.png`)
      const data = readFileSync(file)
      expect(data.byteLength).toBe(expected[kind].bytes)
      expect(data.byteLength).toBeLessThan(250 * 1024)
      expect(createHash("sha256").update(data).digest("hex")).toBe(expected[kind].sha256)
      expect(data.readUInt32BE(16)).toBe(256)
      expect(data.readUInt32BE(20)).toBe(384)
    }
    expect(npcSheetKeyFor("pell-ashby")).toBe("npc-pell-ashby")
    expect(npcIdleUsesGrid("npc-pell-ashby")).toBe(true)
    expect(npcSheetUrl("npc-pell-ashby-walk.png")).toBe("/world/sprites/v1.3/npc-pell-ashby-walk.png")
    expect(npcSheetUrl("npc-pell-ashby-idle.png")).toBe("/world/sprites/v1.3/npc-pell-ashby-idle.png")
  })

  it("loads sprites-v1.4 4-frame idle sheets for the former 1-frame idles", () => {
    for (const sheet of ["mira", "doran", "selene", "npc-gran-hesk", "npc-prior-aldrin", "npc-seraphine-dumont"] as const) {
      expect(npcIdleUsesGrid(sheet)).toBe(true)
      expect(npcSheetUrl(`${sheet}-idle.png`)).toBe(`/world/sprites/v1.4/${sheet}-idle.png`)
      const idleDown = npcAnimationDefs(sheet).find((row) => row.key === `${sheet}-idle-down`)
      expect(idleDown?.frames.map((f) => f.frame)).toEqual([0, 1, 2, 3])
      const file = path.join(process.cwd(), "public/world/sprites/v1.4", `${sheet}-idle.png`)
      const data = readFileSync(file)
      expect(data.readUInt32BE(16)).toBe(256)
      expect(data.readUInt32BE(20)).toBe(384)
    }
  })
})

describe("Pell Ashby pronouns", () => {
  it("uses she/her in NPC quest and dialogue text", () => {
    const roots = [
      "content/eldoria/quests/batch-01-harbor.json",
      "content/eldoria/dialogue/batch-01-harbor.json",
      "content/eldoria/locations/batch-01-harbor.json",
    ]
    const quest = readFileSync(path.join(process.cwd(), roots[0]), "utf8")
    expect(quest).toMatch(/Pell Ashby[\s\S]{0,160}She suspects/)
    const masculine = /\b(he|him|his|himself)\b/i
    for (const rel of roots) {
      const text = readFileSync(path.join(process.cwd(), rel), "utf8")
      for (const match of text.matchAll(/Pell(?: Ashby)?/g)) {
        const window = text.slice(Math.max(0, match.index - 160), match.index + match[0].length + 160)
        expect(window, `${rel} near "${match[0]}"`).not.toMatch(masculine)
      }
    }
  })
})
