import { afterEach, describe, expect, it } from "vitest"
import {
  clearWorld2dTextureSnapshot,
  restoreWorld2dTextures,
  snapshotWorld2dTextures,
  world2dTextureSnapshotSize,
} from "@/lib/world2d/render/texture-reuse"

type Frame = { cutX: number; cutY: number; cutWidth: number; cutHeight: number; width: number; height: number; sourceIndex: number }

function makeTexture(key: string, image: unknown, frames: Record<string, Frame>, extruded = false) {
  const texture: Record<string, unknown> = {
    key,
    source: [{ image }],
    frames,
    added: [] as unknown[],
    getFrameNames: () => Object.keys(frames),
    getSourceImage: () => image,
    add(name: string, sourceIndex: number, x: number, y: number, w: number, h: number) {
      ;(texture.added as unknown[]).push([name, sourceIndex, x, y, w, h])
    },
  }
  if (extruded) texture.__world2dExtruded = true
  return texture
}

function makeGame(textures: Record<string, ReturnType<typeof makeTexture>>, tilemaps: Record<string, unknown> = {}) {
  const created: Record<string, ReturnType<typeof makeTexture>> = {}
  return {
    created,
    textures: {
      exists: (key: string) => key in textures || key in created,
      get: (key: string) => textures[key] ?? created[key],
      getTextureKeys: () => Object.keys(textures),
      addImage: (key: string, image: unknown) => {
        created[key] = makeTexture(key, image, {})
        return created[key]
      },
    },
    cache: {
      tilemap: {
        exists: (key: string) => key in tilemaps,
        get: (key: string) => tilemaps[key],
        add: (key: string, data: unknown) => {
          tilemaps[key] = data
        },
        getKeys: () => Object.keys(tilemaps),
      },
    },
    tilemaps,
  }
}

const img = (w = 256, h = 320) => ({ width: w, height: h, complete: true })

describe("world2d texture reuse across travel remounts", () => {
  afterEach(() => clearWorld2dTextureSnapshot())

  it("snapshots decoded textures and restores them with their frames on the next game", () => {
    const water = img()
    const old = makeGame(
      {
        water: makeTexture("water", water, { "tile-3": { cutX: 67, cutY: 1, cutWidth: 64, cutHeight: 64, width: 64, height: 64, sourceIndex: 0 } }, true),
        __DEFAULT: makeTexture("__DEFAULT", img(32, 32), {}),
      },
      { "region-map": { format: 0, data: { width: 96 } } },
    )
    expect(snapshotWorld2dTextures(old as never)).toBe(1)
    expect(world2dTextureSnapshotSize()).toBe(1)

    const next = makeGame({})
    expect(restoreWorld2dTextures(next as never)).toBe(1)
    expect(next.textures.exists("water")).toBe(true)
    expect(next.textures.exists("__DEFAULT")).toBe(false)
    const restored = next.created.water as unknown as { source: Array<{ image: unknown }>; added: unknown[]; __world2dExtruded?: boolean }
    expect(restored.source[0].image).toBe(water)
    expect(restored.added).toEqual([["tile-3", 0, 67, 1, 64, 64]])
    expect(restored.__world2dExtruded).toBe(true)
    expect(next.tilemaps["region-map"]).toEqual({ format: 0, data: { width: 96 } })
  })

  it("does not replace textures the new game already loaded", () => {
    const old = makeGame({ water: makeTexture("water", img(), {}) })
    snapshotWorld2dTextures(old as never)
    const existing = makeTexture("water", img(1, 1), {})
    const next = makeGame({ water: existing })
    expect(restoreWorld2dTextures(next as never)).toBe(0)
    expect(next.textures.get("water")).toBe(existing)
  })

  it("skips textures whose image never finished loading", () => {
    const old = makeGame({ broken: makeTexture("broken", { width: 0, height: 0 }, {}) })
    expect(snapshotWorld2dTextures(old as never)).toBe(0)
  })

  it("restores nothing when there is no snapshot or no game", () => {
    expect(restoreWorld2dTextures(null)).toBe(0)
    expect(snapshotWorld2dTextures(null)).toBe(0)
  })
})
