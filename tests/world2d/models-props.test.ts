import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { getPropModel, listPropModels, propSheetUrls } from "@/lib/world2d/models/props"

describe("prop model registry", () => {
  it("ships the Rivervale slice props with animation defs", () => {
    const ids = listPropModels().map((model) => model.id)
    expect(ids).toEqual(["door-wood", "chest-oak", "signpost", "moored-boat", "lantern-post"])
    for (const model of listPropModels()) {
      expect(model.origin).toEqual({ x: 0.5, y: 1 })
      expect(model.displayScale).toBe(0.5)
      expect(model.anims.length).toBeGreaterThan(0)
      for (const anim of model.anims) {
        expect(anim.frames.length).toBeGreaterThan(0)
        for (const frame of anim.frames) {
          expect(frame).toBeGreaterThanOrEqual(0)
          expect(frame).toBeLessThan(model.columns)
        }
      }
    }
    expect(getPropModel("door-wood")?.anims.some((anim) => anim.key === "prop-door-wood-open")).toBe(true)
    expect(getPropModel("lantern-post")?.anims[0]?.repeat).toBe(-1)
  })

  it("points at existing engine-neutral prop sheets", () => {
    for (const model of listPropModels()) {
      const file = path.join(process.cwd(), "public", model.sheetUrl.replace(/^\//, ""))
      expect(existsSync(file), model.sheetUrl).toBe(true)
      const buf = readFileSync(file)
      const width = buf.readUInt32BE(16)
      const height = buf.readUInt32BE(20)
      expect(width, model.id).toBe(model.frameWidth * model.columns)
      expect(height, model.id).toBe(model.frameHeight)
    }
    expect(propSheetUrls()).toHaveLength(listPropModels().length)
  })

  it("keeps the prop registry free of Phaser imports", () => {
    const src = readFileSync(path.join(process.cwd(), "lib/world2d/models/props/index.ts"), "utf8")
    expect(src).not.toMatch(/from ["']phaser["']/)
  })

  it("ships an engine-neutral prop atlas that matches the registry", () => {
    const atlas = JSON.parse(
      readFileSync(path.join(process.cwd(), "public/game/sprites/props/props-atlas.json"), "utf8"),
    ) as {
      origin: { x: number; y: number }
      displayScale: number
      props: Array<{ id: string; sheetUrl: string; frameWidth: number; frameHeight: number; columns: number }>
    }
    expect(atlas.origin).toEqual({ x: 0.5, y: 1 })
    expect(atlas.displayScale).toBe(0.5)
    expect(atlas.props.map((prop) => prop.id)).toEqual(listPropModels().map((model) => model.id))
    for (const model of listPropModels()) {
      const entry = atlas.props.find((prop) => prop.id === model.id)
      expect(entry?.sheetUrl).toBe(model.sheetUrl)
      expect(entry?.frameWidth).toBe(model.frameWidth)
      expect(entry?.frameHeight).toBe(model.frameHeight)
      expect(entry?.columns).toBe(model.columns)
    }
  })
})
