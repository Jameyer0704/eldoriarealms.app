import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { flickerIntensity, flickerSeed, FLICKER_PERIOD_MS } from "@/lib/world2d/ambient/flicker"
import { parseWorldObjects } from "@/lib/world2d/ambient/objects"
import {
  acquireParticle,
  countActiveParticles,
  createParticlePool,
  particleCapForViewport,
  PARTICLE_CAP_DESKTOP,
  PARTICLE_CAP_MOBILE,
  releaseParticle,
} from "@/lib/world2d/ambient/pool"
import { advanceAnimatedCell, collectAnimatedCells, collectShorePoints } from "@/lib/world2d/ambient/tiles"
import { startAmbient } from "@/lib/world2d/ambient"
import {
  approachWeight,
  fogScrollDeltaPx,
  overlayTargets,
  stepOverlayWeights,
} from "@/lib/world2d/ambient/overlays"

describe("world2d ambient flicker", () => {
  it("keeps intensity in range and changes faster for torches than windows", () => {
    const seed = flickerSeed(12, 40)
    const torchA = flickerIntensity("torch", 0, seed)
    const torchB = flickerIntensity("torch", FLICKER_PERIOD_MS.torch, seed)
    const windowA = flickerIntensity("window", 0, seed)
    const windowB = flickerIntensity("window", FLICKER_PERIOD_MS.torch, seed)
    expect(torchA).toBeGreaterThanOrEqual(0.45)
    expect(torchA).toBeLessThanOrEqual(1)
    expect(torchB).not.toBeCloseTo(torchA, 5)
    expect(Math.abs(windowB - windowA)).toBeLessThan(Math.abs(torchB - torchA))
  })

  it("is deterministic for the same seed and time", () => {
    expect(flickerIntensity("lamp", 320, 0.25)).toBe(flickerIntensity("lamp", 320, 0.25))
  })
})

describe("world2d ambient pooling", () => {
  it("caps mobile pools below desktop and never exceeds the cap", () => {
    expect(particleCapForViewport(390)).toBe(PARTICLE_CAP_MOBILE)
    expect(particleCapForViewport(1280)).toBe(PARTICLE_CAP_DESKTOP)
    expect(PARTICLE_CAP_MOBILE).toBeLessThan(PARTICLE_CAP_DESKTOP)

    const pool = createParticlePool(PARTICLE_CAP_MOBILE)
    const taken = []
    for (let i = 0; i < PARTICLE_CAP_MOBILE + 5; i++) {
      const particle = acquireParticle(pool)
      if (particle) taken.push(particle)
    }
    expect(taken).toHaveLength(PARTICLE_CAP_MOBILE)
    expect(countActiveParticles(pool)).toBe(PARTICLE_CAP_MOBILE)
    expect(acquireParticle(pool)).toBeNull()
    releaseParticle(taken[0]!)
    expect(countActiveParticles(pool)).toBe(PARTICLE_CAP_MOBILE - 1)
    expect(acquireParticle(pool)).not.toBeNull()
  })
})

describe("world2d ambient tiles and objects", () => {
  it("reads Tiled animations and shore cells from the harbor map", () => {
    const map = JSON.parse(readFileSync(join(process.cwd(), "public/world/maps/harbor_estuary.tmj"), "utf8"))
    const cells = collectAnimatedCells(map)
    expect(cells.length).toBeGreaterThan(0)
    const first = cells[0]!
    expect(first.frames.length).toBeGreaterThan(1)
    const next = advanceAnimatedCell(first, first.frames[0]!.durationMs)
    expect(next).toBe(first.frames[1]!.gid)
    expect(collectShorePoints(map).length).toBeGreaterThan(0)
  })

  it("parses light and ambient objects from type or class", () => {
    const parsed = parseWorldObjects(
      [
        { type: "light", x: 64, y: 64, properties: [{ name: "kind", value: "torch" }] },
        { class: "ambient", x: 96, y: 32, properties: { sound: "gulls", radius_tiles: 6 } },
      ],
      { tilewidth: 32 },
    )
    expect(parsed.lights).toEqual([{ kind: "torch", x: 64, y: 64 }])
    expect(parsed.ambient[0]).toMatchObject({ sound: "gulls", radiusTiles: 6, x: 96, y: 32 })
  })

  it("startAmbient binds Phaser's image factory and survives glow plus particle spawn", () => {
    const { scene, created } = createFaithfulPhaserScene()
    const handle = startAmbient(
      scene,
      { tilewidth: 32, layers: [], tilesets: [] },
      [{ type: "light", x: 64, y: 64, properties: [{ name: "kind", value: "torch" }] }],
    )
    expect(created.length).toBeGreaterThan(1)
    expect(created.some((sprite) => sprite.key === "world2d-ambient-glow")).toBe(true)
    handle.update(16, { x: 10, y: 12 })
    handle.destroy()
  })
})

describe("world2d ambient reduced motion", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("holds a static tile frame, flicker, and hides particles", () => {
    vi.stubGlobal("window", {
      innerWidth: 390,
      matchMedia: (query: string) => ({ matches: query.includes("prefers-reduced-motion: reduce") }),
    })
    const mapJson = JSON.parse(readFileSync(join(process.cwd(), "public/world/maps/harbor_estuary.tmj"), "utf8"))
    const tileWrites: number[] = []
    const map = {
      ...mapJson,
      putTileAt: (gid: number) => {
        tileWrites.push(gid)
      },
    }
    const { scene, created } = createFaithfulPhaserScene()
    const handle = startAmbient(scene, map, [
      { type: "light", x: 64, y: 64, properties: [{ name: "kind", value: "torch" }] },
    ])
    handle.update(500, { x: 10, y: 12 })
    handle.update(500, { x: 10, y: 12 })
    const glow = created.find((sprite) => sprite.key === "world2d-ambient-glow")
    expect(glow).toBeTruthy()
    const alphaAfterFirst = glow!.alpha
    handle.update(500, { x: 10, y: 12 })
    expect(glow!.alpha).toBe(alphaAfterFirst)
    expect(
      created
        .filter((sprite) => sprite.key === "world2d-ambient-mote")
        .every((sprite) => sprite.visible === false),
    ).toBe(true)
    expect(tileWrites.length).toBeGreaterThan(0)
    const cellsPerPass = tileWrites.length / 3
    expect(Number.isInteger(cellsPerPass)).toBe(true)
    expect(tileWrites.slice(-cellsPerPass)).toEqual(tileWrites.slice(0, cellsPerPass))
    handle.destroy()
  })
})

type FaithfulSprite = {
  key: string
  alpha: number
  visible: boolean
  setBlendMode: () => FaithfulSprite
  setDepth: () => FaithfulSprite
  setTint: () => FaithfulSprite
  setDisplaySize: () => FaithfulSprite
  setAlpha: (value: number) => FaithfulSprite
  setScale: () => FaithfulSprite
  setPosition: () => FaithfulSprite
  setVisible: (value: boolean) => FaithfulSprite
  setTexture: (key: string) => FaithfulSprite
  setOrigin: () => FaithfulSprite
  setScrollFactor: () => FaithfulSprite
  destroy: () => void
}

/** Mirrors Phaser.GameObjects.GameObjectFactory#image, which reads this.displayList. */
function createFaithfulPhaserScene() {
  const created: FaithfulSprite[] = []
  const factory = {
    scene: null as unknown,
    displayList: {
      add(sprite: FaithfulSprite) {
        created.push(sprite)
        return sprite
      },
    },
    image(this: { displayList?: { add: (sprite: FaithfulSprite) => FaithfulSprite }; scene?: unknown }, _x: number, _y: number, key: string) {
      if (!this?.displayList) {
        throw new TypeError("Cannot read properties of undefined (reading 'displayList')")
      }
      const sprite: FaithfulSprite = {
        key,
        alpha: 1,
        visible: true,
        setBlendMode() {
          return sprite
        },
        setDepth() {
          return sprite
        },
        setTint() {
          return sprite
        },
        setDisplaySize() {
          return sprite
        },
        setAlpha(value: number) {
          sprite.alpha = value
          return sprite
        },
        setScale() {
          return sprite
        },
        setPosition() {
          return sprite
        },
        setVisible(value: boolean) {
          sprite.visible = value
          return sprite
        },
        setTexture(next: string) {
          sprite.key = next
          return sprite
        },
        setOrigin() {
          return sprite
        },
        setScrollFactor() {
          return sprite
        },
        destroy() {},
      }
      return this.displayList.add(sprite)
    },
  }
  const scene = {
    add: factory,
    textures: {
      exists: () => true,
      createCanvas: () => null,
    },
    scale: { width: 390, height: 844 },
    events: { once() {} },
  }
  factory.scene = scene
  return { scene, created, factory }
}

describe("world2d ambient time-of-day overlays", () => {
  it("targets dusk, night, and fog alphas from Lyra's lighting params", () => {
    expect(overlayTargets("afternoon")).toMatchObject({ dusk: 0, night: 0 })
    expect(overlayTargets("dusk").dusk).toBeGreaterThan(0)
    expect(overlayTargets("dusk").night).toBe(0)
    expect(overlayTargets("night").night).toBeGreaterThan(overlayTargets("dusk").dusk)
    expect(overlayTargets("night").fog).toBeGreaterThan(overlayTargets("afternoon").fog)
  })

  it("fades overlay weights and snaps when reduced motion is on", () => {
    const start = { dusk: 0, night: 0, fog: 0.18 }
    const dusk = overlayTargets("dusk")
    const mid = stepOverlayWeights(start, dusk, 400, false)
    expect(mid.dusk).toBeGreaterThan(0)
    expect(mid.dusk).toBeLessThan(dusk.dusk)
    expect(stepOverlayWeights(start, dusk, 16, true)).toEqual(dusk)
    expect(approachWeight(0, 1, 800, false)).toBe(1)
  })

  it("stops fog scroll when reduced motion is requested", () => {
    expect(fogScrollDeltaPx(1000, false)).toBeCloseTo(14, 5)
    expect(fogScrollDeltaPx(1000, true)).toBe(0)
  })

  it("ships overlay PNGs under 250 KB", () => {
    for (const file of [
      "overlay-dusk-tint-v1.png",
      "overlay-night-tint-v1.png",
      "overlay-bridge-fog-v1.png",
    ]) {
      const size = readFileSync(join(process.cwd(), "public/world/overlays", file)).byteLength
      expect(size).toBeLessThanOrEqual(250 * 1024)
    }
  })
})
