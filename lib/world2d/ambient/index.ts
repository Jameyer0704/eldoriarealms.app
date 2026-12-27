import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { flickerIntensity, flickerSeed, type LightKind } from "@/lib/world2d/ambient/flicker"
import {
  parseWorldObjects,
  playerWorldPoint,
  type ParsedLight,
} from "@/lib/world2d/ambient/objects"
import {
  acquireParticle,
  countActiveParticles,
  createParticlePool,
  particleCapForViewport,
  releaseParticle,
  type ParticleKind,
  type PooledParticle,
} from "@/lib/world2d/ambient/pool"
import {
  advanceAnimatedCell,
  collectAnimatedCells,
  collectShorePoints,
  type AnimatedCell,
  type ShorePoint,
} from "@/lib/world2d/ambient/tiles"
import {
  DUSK_OVERLAY_KEY,
  DUSK_OVERLAY_URL,
  FOG_OVERLAY_KEY,
  FOG_OVERLAY_URL,
  NIGHT_OVERLAY_KEY,
  NIGHT_OVERLAY_URL,
  fogBandRect,
  fogScrollDeltaPx,
  overlayTargets,
  prefersReducedMotion,
  readAmbientTimeOfDay,
  stepOverlayWeights,
  type OverlayWeights,
} from "@/lib/world2d/ambient/overlays"
import { getAudioHandle } from "@/lib/world2d/audio/registry"
import { startLivingWorld, type LivingWorldHandle } from "@/lib/world2d/ambient/living"

export type AmbientHandle = {
  update(dt: number, player: unknown): void
  destroy(): void
}

type GlowSprite = {
  setAlpha?(value: number): unknown
  setScale?(value: number): unknown
  destroy?: () => void
  alpha?: number
}

type ParticleSprite = {
  setPosition?(x: number, y: number): unknown
  setAlpha?(value: number): unknown
  setVisible?(value: boolean): unknown
  setTexture?(key: string): unknown
  destroy?: () => void
}

type OverlaySprite = {
  setAlpha?(value: number): unknown
  setDepth?: (depth: number) => unknown
  setScrollFactor?: (x: number, y?: number) => unknown
  setDisplaySize?: (w: number, h: number) => unknown
  setBlendMode?: (mode: unknown) => unknown
  setOrigin?: (x: number, y?: number) => unknown
  setTint?: (tint: number) => unknown
  destroy?: () => void
  tilePositionX?: number
}

type SceneLike = {
  add?: {
    image?: (x: number, y: number, key: string) => GlowSprite & ParticleSprite & OverlaySprite
    tileSprite?: (
      x: number,
      y: number,
      width: number,
      height: number,
      key: string,
    ) => OverlaySprite
  }
  textures?: {
    exists?: (key: string) => boolean
    createCanvas?: (key: string, width: number, height: number) => {
      getContext: () => CanvasRenderingContext2D | null
      refresh?: () => void
    } | null
  }
  load?: {
    image?: (key: string, url: string) => unknown
    start?: () => unknown
    isLoading?: () => boolean
  }
  cameras?: { main?: { width?: number; height?: number } }
  scale?: { width?: number; height?: number }
  events?: { once?: (event: string, fn: () => void) => void }
}

type MapLike = {
  putTileAt?: (
    tile: number,
    col: number,
    row: number,
    recalc?: boolean,
    layer?: string,
  ) => unknown
  getLayer?: (name: string) => unknown
}

const GLOW_KEY = "world2d-ambient-glow"
const SPARK_KEY = "world2d-ambient-spark"
const SMOKE_KEY = "world2d-ambient-smoke"
const MOTE_KEY = "world2d-ambient-mote"
const ADD_BLEND = 1
const MULTIPLY_BLEND = 2

/**
 * Contract: `startAmbient(scene, map, objects) -> { update(dt, player), destroy() }`
 * Plays Tiled tile animations, light flicker/glow, and pooled particles.
 */
export function startAmbient(scene: unknown, map: unknown, objects: unknown): AmbientHandle {
  const runtime = new AmbientRuntime(scene, map, objects)
  runtime.start()
  return runtime
}

class AmbientRuntime implements AmbientHandle {
  private readonly scene: SceneLike
  private readonly map: MapLike
  private readonly lights: ParsedLight[]
  private readonly chimneys: Array<{ x: number; y: number }>
  private readonly cells: AnimatedCell[]
  private readonly shores: ShorePoint[]
  private readonly pool: PooledParticle[]
  private readonly glows: Array<{ light: ParsedLight; sprite: GlowSprite | null; seed: number }>
  private readonly sprites = new Map<PooledParticle, ParticleSprite>()
  private timeMs = 0
  private spawnAcc = 0
  private hidden = false
  private destroyed = false
  private player = { x: 0, y: 0 }
  private overlayWeights: OverlayWeights = { dusk: 0, night: 0, fog: 0 }
  private duskOverlay: OverlaySprite | null = null
  private nightOverlay: OverlaySprite | null = null
  private fogOverlay: OverlaySprite | null = null
  private overlaysRequested = false
  private reducedMotion = false
  private living: LivingWorldHandle | null = null
  private readonly onVisibility = () => {
    this.hidden = typeof document !== "undefined" ? document.hidden : false
  }

  constructor(scene: unknown, map: unknown, objects: unknown) {
    this.scene = (scene && typeof scene === "object" ? scene : {}) as SceneLike
    this.map = (map && typeof map === "object" ? map : {}) as MapLike
    const parsed = parseWorldObjects(objects, map)
    this.lights = parsed.lights
    this.chimneys = parsed.chimneys
    this.cells = collectAnimatedCells(map)
    this.shores = collectShorePoints(map)
    const width = this.scene.scale?.width ?? (typeof window !== "undefined" ? window.innerWidth : 390)
    this.pool = createParticlePool(particleCapForViewport(width))
    this.glows = this.lights.map((light) => ({ light, sprite: null, seed: flickerSeed(light.x, light.y) }))
    const audio = scene && typeof scene === "object" ? getAudioHandle(scene) : undefined
    audio?.bindAmbientSources(parsed.ambient)
  }

  start(): void {
    this.ensureTextures()
    this.spawnGlows()
    this.spawnSpritePool()
    this.reducedMotion = prefersReducedMotion()
    this.requestOverlayLoads()
    this.ensureOverlays()
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibility)
      this.hidden = document.hidden
    }
    this.scene.events?.once?.("shutdown", () => this.destroy())
    this.scene.events?.once?.("destroy", () => this.destroy())
    this.living = startLivingWorld(this.scene)
  }

  update(dt: number, player: unknown): void {
    if (this.destroyed || this.hidden) return
    const dtMs = normalizeDtMs(dt)
    this.reducedMotion = prefersReducedMotion()
    this.timeMs += dtMs
    const point = playerWorldPoint(player)
    if (point) this.player = point

    this.updateTiles(dtMs)
    this.updateLights()
    this.updateParticles(dtMs)
    this.living?.update(dtMs)
    this.updateOverlays(dtMs)

    if (point) {
      const audio = getAudioHandle(this.scene as object)
      audio?.setListener(point.x, point.y)
    }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibility)
    for (const glow of this.glows) glow.sprite?.destroy?.()
    for (const sprite of this.sprites.values()) sprite.destroy?.()
    this.sprites.clear()
    this.duskOverlay?.destroy?.()
    this.nightOverlay?.destroy?.()
    this.fogOverlay?.destroy?.()
    this.duskOverlay = null
    this.nightOverlay = null
    this.fogOverlay = null
    this.living?.destroy()
    this.living = null
  }

  private requestOverlayLoads(): void {
    const load = this.scene.load
    const textures = this.scene.textures
    if (!load?.image) return
    let queued = false
    if (!textures?.exists?.(DUSK_OVERLAY_KEY)) {
      load.image(DUSK_OVERLAY_KEY, DUSK_OVERLAY_URL)
      queued = true
    }
    if (!textures?.exists?.(NIGHT_OVERLAY_KEY)) {
      load.image(NIGHT_OVERLAY_KEY, NIGHT_OVERLAY_URL)
      queued = true
    }
    if (!textures?.exists?.(FOG_OVERLAY_KEY)) {
      load.image(FOG_OVERLAY_KEY, FOG_OVERLAY_URL)
      queued = true
    }
    if (queued && !load.isLoading?.()) load.start?.()
    this.overlaysRequested = true
  }

  private ensureOverlays(): void {
    if (this.duskOverlay && this.nightOverlay && this.fogOverlay) return
    const textures = this.scene.textures
    const add = this.scene.add
    if (!add?.image) return
    const viewW = this.scene.cameras?.main?.width ?? this.scene.scale?.width ?? 390
    const viewH = this.scene.cameras?.main?.height ?? this.scene.scale?.height ?? 844
    if (!this.duskOverlay && textures?.exists?.(DUSK_OVERLAY_KEY)) {
      const sprite = add.image(0, 0, DUSK_OVERLAY_KEY)
      sprite.setOrigin?.(0, 0)
      sprite.setScrollFactor?.(0)
      sprite.setDisplaySize?.(viewW, viewH)
      sprite.setBlendMode?.(MULTIPLY_BLEND)
      sprite.setDepth?.(9500)
      sprite.setAlpha?.(this.overlayWeights.dusk)
      this.duskOverlay = sprite
    }
    if (!this.nightOverlay && textures?.exists?.(NIGHT_OVERLAY_KEY)) {
      const sprite = add.image(0, 0, NIGHT_OVERLAY_KEY)
      sprite.setOrigin?.(0, 0)
      sprite.setScrollFactor?.(0)
      sprite.setDisplaySize?.(viewW, viewH)
      sprite.setBlendMode?.(MULTIPLY_BLEND)
      sprite.setDepth?.(9501)
      sprite.setAlpha?.(this.overlayWeights.night)
      this.nightOverlay = sprite
    }
    if (!this.fogOverlay && textures?.exists?.(FOG_OVERLAY_KEY)) {
      const band = fogBandRect()
      const sprite = add.tileSprite
        ? add.tileSprite(band.x, band.y, band.width, band.height, FOG_OVERLAY_KEY)
        : add.image(band.x, band.y, FOG_OVERLAY_KEY)
      sprite.setOrigin?.(0, 0)
      sprite.setDisplaySize?.(band.width, band.height)
      sprite.setDepth?.(40)
      sprite.setAlpha?.(this.overlayWeights.fog)
      this.fogOverlay = sprite
    }
  }

  private updateOverlays(dtMs: number): void {
    if (!this.overlaysRequested) this.requestOverlayLoads()
    this.ensureOverlays()
    this.reducedMotion = prefersReducedMotion()
    const target = overlayTargets(readAmbientTimeOfDay(this.scene))
    const weather = this.living?.weather()
    if (weather?.kind === "fog") target.fog = Math.max(target.fog, weather.fogAlpha)
    if (weather?.kind === "rain") target.fog = Math.max(target.fog, weather.fogAlpha)
    this.overlayWeights = stepOverlayWeights(this.overlayWeights, target, dtMs, this.reducedMotion)
    this.duskOverlay?.setAlpha?.(this.overlayWeights.dusk)
    this.nightOverlay?.setAlpha?.(this.overlayWeights.night)
    this.fogOverlay?.setAlpha?.(this.overlayWeights.fog)
    if (this.fogOverlay && typeof this.fogOverlay.tilePositionX === "number") {
      this.fogOverlay.tilePositionX += fogScrollDeltaPx(dtMs, this.reducedMotion)
    }
  }

  private updateTiles(dtMs: number): void {
    if (!this.cells.length || typeof this.map.putTileAt !== "function") return
    for (const cell of this.cells) {
      if (this.reducedMotion) {
        const frame = cell.frames[0]
        if (!frame) continue
        cell.frameIndex = 0
        cell.elapsedMs = 0
        this.map.putTileAt(frame.gid, cell.col, cell.row, false, cell.layerName || undefined)
        continue
      }
      const gid = advanceAnimatedCell(cell, dtMs)
      if (gid == null) continue
      this.map.putTileAt(gid, cell.col, cell.row, false, cell.layerName || undefined)
    }
  }

  private updateLights(): void {
    for (const glow of this.glows) {
      const intensity = this.reducedMotion ? 0.75 : flickerIntensity(glow.light.kind, this.timeMs, glow.seed)
      glow.sprite?.setAlpha?.(0.18 + intensity * 0.42)
      glow.sprite?.setScale?.(0.85 + intensity * 0.25)
    }
  }

  private updateParticles(dtMs: number): void {
    if (this.reducedMotion) {
      for (const particle of this.pool) {
        if (!particle.active) continue
        releaseParticle(particle)
        this.sprites.get(particle)?.setVisible?.(false)
      }
      return
    }
    this.spawnAcc += dtMs
    if (this.spawnAcc >= 90) {
      this.spawnAcc = 0
      this.trySpawn()
    }
    for (const particle of this.pool) {
      if (!particle.active) continue
      particle.lifeMs -= dtMs
      if (particle.lifeMs <= 0) {
        releaseParticle(particle)
        this.sprites.get(particle)?.setVisible?.(false)
        continue
      }
      particle.x += particle.vx * (dtMs / 1000)
      particle.y += particle.vy * (dtMs / 1000)
      const sprite = this.sprites.get(particle)
      const fade = particle.lifeMs / particle.maxLifeMs
      sprite?.setPosition?.(particle.x, particle.y)
      sprite?.setAlpha?.(Math.max(0, fade))
      sprite?.setVisible?.(true)
    }
  }

  private trySpawn(): void {
    if (countActiveParticles(this.pool) >= this.pool.length) return
    const roll = Math.random()
    if (this.shores.length && roll < 0.4) {
      const shore = this.shores[(Math.random() * this.shores.length) | 0]!
      this.spawnParticle("sparkle", shore.col * LOGICAL_TILE_PX + 16, shore.row * LOGICAL_TILE_PX + 16)
      return
    }
    if (this.chimneys.length && roll < 0.6) {
      const chimney = this.chimneys[(Math.random() * this.chimneys.length) | 0]!
      this.spawnParticle("smoke", chimney.x, chimney.y)
      return
    }
    const fireflyLight = this.lights.find((light) => light.kind !== "torch")
    if (fireflyLight && roll < 0.75) {
      this.spawnParticle("firefly", fireflyLight.x + (Math.random() - 0.5) * 28, fireflyLight.y + (Math.random() - 0.5) * 20)
      return
    }
    const torch = this.lights.find((light) => light.kind === "torch")
    if (torch && roll < 0.85) {
      this.spawnParticle("smoke", torch.x, torch.y - 6)
      return
    }
    this.spawnParticle("dust", this.player.x + (Math.random() - 0.5) * 80, this.player.y + (Math.random() - 0.5) * 60)
  }

  private spawnParticle(kind: ParticleKind, x: number, y: number): void {
    const particle = acquireParticle(this.pool)
    if (!particle) return
    particle.kind = kind
    particle.x = x
    particle.y = y
    particle.maxLifeMs = kind === "smoke" ? 1400 : kind === "sparkle" ? 700 : 1600
    particle.lifeMs = particle.maxLifeMs
    particle.size = kind === "smoke" ? 5 : 2
    if (kind === "smoke") {
      particle.vx = (Math.random() - 0.5) * 6
      particle.vy = -10 - Math.random() * 8
    } else if (kind === "sparkle") {
      particle.vx = (Math.random() - 0.5) * 8
      particle.vy = -4 - Math.random() * 6
    } else if (kind === "firefly") {
      particle.vx = (Math.random() - 0.5) * 10
      particle.vy = (Math.random() - 0.5) * 8
    } else {
      particle.vx = (Math.random() - 0.5) * 4
      particle.vy = -2 - Math.random() * 3
    }
    const sprite = this.sprites.get(particle)
    sprite?.setTexture?.(particleTexture(kind))
    sprite?.setPosition?.(x, y)
    sprite?.setVisible?.(true)
  }

  private spawnGlows(): void {
    if (!this.scene.add?.image) return
    for (const glow of this.glows) {
      const sprite = this.scene.add.image(glow.light.x, glow.light.y, GLOW_KEY)
      sprite.setBlendMode?.(ADD_BLEND)
      sprite.setDepth?.(glow.light.y + 4)
      sprite.setTint?.(glowTint(glow.light.kind))
      sprite.setDisplaySize?.(glowSize(glow.light.kind), glowSize(glow.light.kind))
      glow.sprite = sprite
    }
  }

  private spawnSpritePool(): void {
    if (!this.scene.add?.image) return
    for (const particle of this.pool) {
      const sprite = this.scene.add.image(0, 0, MOTE_KEY)
      sprite.setBlendMode?.(ADD_BLEND)
      sprite.setDepth?.(9000)
      sprite.setVisible?.(false)
      this.sprites.set(particle, sprite)
    }
  }

  private ensureTextures(): void {
    makeRadialTexture(this.scene, GLOW_KEY, 64, "rgba(255, 196, 110, 0.95)", "rgba(255, 140, 40, 0)")
    makeRadialTexture(this.scene, SPARK_KEY, 8, "rgba(210, 240, 255, 0.95)", "rgba(210, 240, 255, 0)")
    makeRadialTexture(this.scene, SMOKE_KEY, 12, "rgba(210, 210, 210, 0.55)", "rgba(180, 180, 180, 0)")
    makeRadialTexture(this.scene, MOTE_KEY, 6, "rgba(255, 244, 210, 0.9)", "rgba(255, 244, 210, 0)")
  }
}

function particleTexture(kind: ParticleKind): string {
  if (kind === "sparkle") return SPARK_KEY
  if (kind === "smoke") return SMOKE_KEY
  return MOTE_KEY
}

function glowTint(kind: LightKind): number {
  if (kind === "torch") return 0xffb15a
  if (kind === "window") return 0xffe0a0
  return 0xffd27a
}

function glowSize(kind: LightKind): number {
  if (kind === "torch") return 46
  if (kind === "window") return 38
  return 54
}

function makeRadialTexture(
  scene: SceneLike,
  key: string,
  size: number,
  inner: string,
  outer: string,
): void {
  if (scene.textures?.exists?.(key)) return
  const canvas = scene.textures?.createCanvas?.(key, size, size)
  const ctx = canvas?.getContext()
  if (!canvas || !ctx) return
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(1, outer)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  canvas.refresh?.()
}

function normalizeDtMs(dt: number): number {
  if (!Number.isFinite(dt) || dt <= 0) return 16
  return dt <= 1 ? dt * 1000 : dt
}
