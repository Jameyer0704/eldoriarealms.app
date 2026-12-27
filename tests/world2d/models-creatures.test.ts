import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  CREATURE_ANIMS,
  CREATURE_DIRECTIONS,
  CREATURE_FRAME_PX,
  creatureFrameIndex,
  getCreatureModel,
  hitFlashSample,
  knockbackSample,
  listCreatureModels,
} from "@/lib/world2d/models/creatures"

function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

describe("creature model registry", () => {
  it("ships the slice wolf and goblin with every required animation", () => {
    const ids = listCreatureModels().map((model) => model.id)
    expect(ids).toEqual(["wolf", "goblin"])
    for (const model of listCreatureModels()) {
      expect(model.frameWidth).toBe(CREATURE_FRAME_PX)
      expect(model.frameHeight).toBe(CREATURE_FRAME_PX)
      expect(model.origin).toEqual({ x: 0.5, y: 1 })
      expect(model.displayScale).toBe(0.5)
      for (const anim of CREATURE_ANIMS) {
        for (const facing of CREATURE_DIRECTIONS) {
          const def = model.anims[anim][facing]
          expect(def.frames).toHaveLength(4)
          expect(def.key).toBe(`creature-${model.id}-${anim}-${facing}`)
          for (const frame of def.frames) {
            expect(frame).toBeGreaterThanOrEqual(0)
            expect(frame).toBeLessThan(4 * 20)
          }
        }
      }
      expect(model.anims.idle.down.repeat).toBe(-1)
      expect(model.anims.death.down.repeat).toBe(0)
    }
  })

  it("maps direction and animation rows onto the packed sheet", () => {
    expect(creatureFrameIndex("down", "idle", 0)).toBe(0)
    expect(creatureFrameIndex("down", "move", 0)).toBe(4)
    expect(creatureFrameIndex("left", "idle", 0)).toBe(20)
    expect(creatureFrameIndex("up", "death", 3)).toBe(79)
    expect(getCreatureModel("wolf")?.sheetUrl).toBe("/game/sprites/creatures/wolf.png")
  })

  it("keeps creature registries free of Phaser imports", () => {
    const files = [
      "lib/world2d/models/creatures/index.ts",
      "lib/world2d/models/creatures/registry.ts",
      "lib/world2d/models/creatures/combat-fx.ts",
      "lib/world2d/models/icons/lookup.ts",
      "lib/world2d/models/props/index.ts",
    ]
    for (const file of files) {
      const src = readFileSync(path.join(process.cwd(), file), "utf8")
      expect(src).not.toMatch(/from ["']phaser["']/)
    }
  })

  it("ships packed 96px sheets for the slice creatures", () => {
    for (const id of ["wolf", "goblin"]) {
      const file = path.join(process.cwd(), `public/game/sprites/creatures/${id}.png`)
      expect(existsSync(file)).toBe(true)
      expect(pngSize(file)).toEqual({ width: 384, height: 1920 })
    }
  })

  it("keeps every creature frame inside the 96px cell with room for the outline", async () => {
    const sharp = (await import("sharp")).default
    for (const id of ["wolf", "goblin"]) {
      const file = path.join(process.cwd(), `public/game/sprites/creatures/${id}.png`)
      const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 4; col++) {
          let minX = 96
          let minY = 96
          let maxX = -1
          let maxY = -1
          let opaque = 0
          for (let y = 0; y < 96; y++) {
            for (let x = 0; x < 96; x++) {
              const alpha = data[((row * 96 + y) * info.width + (col * 96 + x)) * 4 + 3]
              if (alpha <= 20) continue
              opaque++
              if (x < minX) minX = x
              if (y < minY) minY = y
              if (x > maxX) maxX = x
              if (y > maxY) maxY = y
            }
          }
          expect(opaque, `${id} ${row},${col} empty`).toBeGreaterThan(80)
          expect(minX, `${id} ${row},${col} left`).toBeGreaterThanOrEqual(2)
          expect(minY, `${id} ${row},${col} top`).toBeGreaterThanOrEqual(2)
          expect(maxX, `${id} ${row},${col} right`).toBeLessThanOrEqual(93)
          expect(maxY, `${id} ${row},${col} bottom`).toBeLessThanOrEqual(93)
        }
      }
    }
  })
})

describe("creature combat visual helpers", () => {
  it("flashes warm white and then clears", () => {
    expect(hitFlashSample(0).done).toBe(false)
    expect(hitFlashSample(0).tint).toBe(0xfff4d6)
    expect(hitFlashSample(200).done).toBe(true)
  })

  it("knocks the sprite away from the attacker and settles", () => {
    const mid = knockbackSample({ x: 0, y: 0 }, { x: 10, y: 0 }, 0)
    expect(mid.dx).toBeGreaterThan(0)
    expect(knockbackSample({ x: 0, y: 0 }, { x: 10, y: 0 }, 200).done).toBe(true)
  })
})
