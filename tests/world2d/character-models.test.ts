import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  CHARACTER_LAYER_ORDER,
  WORLD2D_IDLE_FRAMES,
  WORLD2D_WALK_FRAMES,
  composeLayers,
  framesForDirection,
  getCharacterModel,
  layerCompositionOrder,
  listSliceCharacterModels,
  planCharacterLoads,
  planCharacterSpawn,
  resolveCharacterId,
  sheetPixelSize,
} from "@/lib/world2d/models/characters"
import {
  EXPLORE_SPRITE_SHEETS,
  exploreSpritePaint,
  listExploreSpriteSheets,
} from "@/lib/world2d/models/characters/explore-sheets"
import { spawnCharacter } from "@/lib/world2d/models/characters/phaser-adapter"
import {
  authoredWorldCharacter,
  listAuthoredWorldCharacterIds,
} from "@/lib/world2d/models/characters/world-visual"

function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

function webpSize(file: string): { width: number; height: number } {
  const data = readFileSync(file)
  if (data.subarray(12, 16).toString() === "VP8X") {
    return {
      width: 1 + data.readUIntLE(24, 3),
      height: 1 + data.readUIntLE(27, 3),
    }
  }
  if (data.subarray(12, 16).toString() === "VP8L") {
    const bits = data.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return {
    width: data.readUInt16LE(26) & 0x3fff,
    height: data.readUInt16LE(28) & 0x3fff,
  }
}

function publicPath(src: string): string {
  return path.join(process.cwd(), "public", src.replace(/^\//, ""))
}

describe("character model animation config", () => {
  it("declares explicit walk and idle grids for every slice model", () => {
    for (const model of listSliceCharacterModels()) {
      expect(model.adult).toBe(true)
      expect(model.age).toBeGreaterThanOrEqual(21)
      expect(model.frame.width).toBe(64)
      expect(model.frame.height).toBe(96)
      expect(model.frame.originX).toBe(0.5)
      expect(model.frame.originY).toBe(1)
      expect(model.frame.scale).toBe(0.5)
      expect(model.sheets.walk.frameW).toBe(64)
      expect(model.sheets.walk.frameH).toBe(96)
      expect(model.sheets.walk.cols).toBeGreaterThanOrEqual(4)
      expect(model.sheets.idle.cols).toBeGreaterThanOrEqual(4)
      expect(framesForDirection(model.sheets.walk, "down").length).toBe(
        model.sheets.walk.framesPerDirection,
      )
      expect(framesForDirection(model.sheets.idle, "up").length).toBe(
        model.sheets.idle.framesPerDirection,
      )
    }
    const kael = getCharacterModel("kael-thornmantle")
    expect(kael?.romanceable).toBe(true)
    expect(kael?.sheets.walk.framesPerDirection).toBe(WORLD2D_WALK_FRAMES)
    expect(kael?.sheets.idle.framesPerDirection).toBe(WORLD2D_IDLE_FRAMES)
  })

  it("maps one-row idle sheets to one frame per direction", () => {
    const player = getCharacterModel("player")!
    expect(player.sheets.idle.rows).toBe(1)
    expect(framesForDirection(player.sheets.idle, "down")).toEqual([0])
    expect(framesForDirection(player.sheets.idle, "left")).toEqual([1])
    expect(framesForDirection(player.sheets.idle, "right")).toEqual([2])
    expect(framesForDirection(player.sheets.idle, "up")).toEqual([3])
    expect(framesForDirection(player.sheets.walk, "left")).toEqual([4, 5, 6, 7])
  })
})

describe("paper-doll layer composition", () => {
  it("composites in hair-back, body, outfit, accessory, hair-front order", () => {
    const player = getCharacterModel("player")!
    expect(layerCompositionOrder(player)).toEqual([...CHARACTER_LAYER_ORDER])

    const fill = (rgba: [number, number, number, number]) => ({
      width: 1,
      height: 1,
      data: Uint8ClampedArray.from(rgba),
    })
    const composed = composeLayers([
      fill([255, 0, 0, 255]),
      fill([0, 255, 0, 128]),
      fill([0, 0, 255, 255]),
    ])
    expect(Array.from(composed.data)).toEqual([0, 0, 255, 255])
  })
})

describe("character registry lookups", () => {
  it("resolves canonical ids and aliases used by Rivervale maps", () => {
    expect(resolveCharacterId("kael_rivervale")).toBe("kael-thornmantle")
    expect(resolveCharacterId("gran_innkeep")).toBe("gran-hesk")
    expect(resolveCharacterId("prior_aldrin")).toBe("prior-aldrin")
    expect(getCharacterModel("missing-npc")).toBeNull()
    expect(listSliceCharacterModels().map((model) => model.id)).toEqual([
      "player",
      "kael-thornmantle",
      "gran-hesk",
      "prior-aldrin",
    ])
  })

  it("plans loads and spawns without a renderer", () => {
    const loads = planCharacterLoads(["player", "kael-thornmantle"])
    expect(loads.some((entry) => entry.key === "player-walk")).toBe(true)
    expect(loads.every((entry) => entry.frameWidth === 64 && entry.frameHeight === 96)).toBe(true)
    const plan = planCharacterSpawn("kael-rivervale", 40, 80, "left")
    expect(plan.id).toBe("kael-thornmantle")
    expect(plan.scale).toBe(0.5)
    expect(plan.originY).toBe(1)
    expect(plan.idleAnimKey).toBe("kael-thornmantle-idle-left")
  })

  it("spawns through the Phaser adapter at the shared scale and origin", () => {
    const created: string[] = []
    const sprite = {
      x: 0,
      y: 0,
      setScale(value: number) {
        created.push(`scale:${value}`)
        return this
      },
      setOrigin(x: number, y: number) {
        created.push(`origin:${x},${y}`)
        return this
      },
      setDepth(value: number) {
        created.push(`depth:${value}`)
        return this
      },
      anims: {
        play(key: string) {
          created.push(`play:${key}`)
        },
      },
    }
    const handle = spawnCharacter(
      {
        add: { sprite: () => sprite },
        anims: {
          exists: () => false,
          create: (config) => {
            created.push(`anim:${config.key}:${config.frames.length}`)
          },
        },
      },
      "gran-hesk",
      12,
      34,
    )
    expect(handle.id).toBe("gran-hesk")
    expect(created).toContain("scale:0.5")
    expect(created).toContain("origin:0.5,1")
    expect(created).toContain("play:gran-hesk-idle-down")
    handle.playAttack()
    expect(created).toContain("play:gran-hesk-attack-down")
  })
})

describe("explore sprite sheet grids", () => {
  it("records the measured cols/rows/frame size for every classic sheet", () => {
    expect(EXPLORE_SPRITE_SHEETS["avatar-player"].idle).toMatchObject({
      cols: 5,
      rows: 4,
      frameW: 160,
      frameH: 192,
    })
    expect(EXPLORE_SPRITE_SHEETS["avatar-player"].walk).toMatchObject({
      cols: 5,
      rows: 4,
      frameW: 160,
      frameH: 192,
    })
    expect(EXPLORE_SPRITE_SHEETS["npc-ysra-venn"].idle).toMatchObject({ cols: 5, rows: 4 })
    expect(EXPLORE_SPRITE_SHEETS["npc-ysra-venn"].walk).toMatchObject({ cols: 5, rows: 4 })
    expect(EXPLORE_SPRITE_SHEETS["npc-orren-vale"].idle).toMatchObject({ cols: 5, rows: 4 })
    expect(EXPLORE_SPRITE_SHEETS["npc-miri"].walk).toMatchObject({ cols: 5, rows: 3 })
  })

  it("matches every explore sheet grid to the shipped image dimensions", () => {
    for (const { id, layout } of listExploreSpriteSheets()) {
      for (const grid of [layout.idle, layout.walk]) {
        const size = webpSize(publicPath(grid.src))
        expect(size, id).toEqual(sheetPixelSize(grid))
      }
    }
  })

  it("paints one frame instead of squashing a multi-row sheet into one row", () => {
    const idle = exploreSpritePaint("npc-orren-vale", "down", false, 104)
    expect(idle.metrics.backgroundSize).toBe(
      `${160 * 5 * (104 / 192)}px ${192 * 4 * (104 / 192)}px`,
    )
    expect(idle.metrics.backgroundPosition).toBe("0px 0px")

    const walk0 = exploreSpritePaint("avatar-player", "right", true, 112, 0)
    const walk2 = exploreSpritePaint("avatar-player", "left", true, 112, 2)
    expect(walk0.grid.cols).toBe(5)
    expect(walk0.grid.rows).toBe(4)
    expect(walk0.cell).toEqual({ col: 1, row: 2 })
    expect(walk2.cell).toEqual({ col: 3, row: 1 })
    expect(walk2.mirror).toBe(false)
  })
})

describe("slice sheet files", () => {
  it("ships Lyra sheets for player, Gran, and Prior at the declared grids", () => {
    for (const id of ["player", "gran-hesk", "prior-aldrin"]) {
      const model = getCharacterModel(id)!
      for (const anim of ["walk", "idle"] as const) {
        const sheet = model.sheets[anim]
        expect(pngSize(publicPath(sheet.src))).toEqual(sheetPixelSize(sheet))
      }
    }
  })

  it("ships Kael sheets and atlas frames at the declared grids", () => {
    const kael = getCharacterModel("kael-thornmantle")!
    const atlas = JSON.parse(
      readFileSync(publicPath("/game/sprites/characters/kael-thornmantle/atlas.json"), "utf8"),
    ) as {
      frameWidth: number
      frameHeight: number
      feetY: number
      origin: { x: number; y: number }
      scale: number
      sheets: Record<string, { cols: number; rows: number; frames: unknown[] }>
    }
    expect(atlas.frameWidth).toBe(64)
    expect(atlas.frameHeight).toBe(96)
    expect(atlas.feetY).toBe(93)
    expect(atlas.origin).toEqual({ x: 0.5, y: 1 })
    expect(atlas.scale).toBe(0.5)
    for (const anim of ["idle", "walk", "attack", "hurt", "death"] as const) {
      const sheet = kael.sheets[anim]
      expect(pngSize(publicPath(sheet.src))).toEqual(sheetPixelSize(sheet))
      expect(atlas.sheets[anim]?.cols).toBe(sheet.cols)
      expect(atlas.sheets[anim]?.rows).toBe(sheet.rows)
      expect(atlas.sheets[anim]?.frames).toHaveLength(sheet.cols * sheet.rows)
    }
  })

  it("routes only authored world sheets through the character registry", () => {
    expect(listAuthoredWorldCharacterIds()).toEqual(["kael-thornmantle"])
    expect(authoredWorldCharacter("kael_rivervale")?.id).toBe("kael-thornmantle")
    expect(authoredWorldCharacter("gran-hesk")).toBeNull()
    expect(authoredWorldCharacter("ysra-venn")).toBeNull()
  })

  it("keeps Phaser imports out of engine-agnostic character modules", () => {
    const root = path.join(process.cwd(), "lib/world2d/models/characters")
    for (const file of [
      "anims.ts",
      "catalog.ts",
      "explore-sheets.ts",
      "layers.ts",
      "load-plan.ts",
      "registry.ts",
      "sheet-grid.ts",
      "spawn.ts",
      "types.ts",
      "world-visual.ts",
    ]) {
      const src = readFileSync(path.join(root, file), "utf8")
      expect(src, file).not.toMatch(/from ["']phaser["']/)
    }
  })
})
