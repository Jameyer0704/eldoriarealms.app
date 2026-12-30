/**
 * Dev/runtime texture reuse across world2d scene remounts (door travel).
 *
 * Each travel destroys the Phaser.Game, which drops every decoded texture, so
 * the next scene re-fetches (from HTTP cache) and re-decodes every sheet during
 * its preload. This keeps the decoded image sources and frame layouts from the
 * outgoing game and re-registers them on the incoming game before its loader
 * queues files, so the host's `textures.exists(key)` checks skip those loads.
 *
 * Hooked from the dev travel marks: teardown snapshots, scene-create restores.
 */

type FrameLike = {
  name: string | number
  sourceIndex?: number
  cutX: number
  cutY: number
  cutWidth?: number
  cutHeight?: number
  width: number
  height: number
}

type TextureLike = {
  key: string
  source?: Array<{ image?: unknown; source?: unknown }>
  frames?: Record<string, FrameLike>
  getFrameNames?: (includeBase?: boolean) => string[]
  getSourceImage?: () => unknown
  dataSource?: unknown
}

type TextureManagerLike = {
  exists: (key: string) => boolean
  get: (key: string) => TextureLike
  getTextureKeys?: () => string[]
  addImage?: (key: string, source: unknown) => TextureLike | null
  list?: Record<string, TextureLike>
}

type CacheLike = {
  exists: (key: string) => boolean
  get: (key: string) => unknown
  add: (key: string, data: unknown) => unknown
}

type GameLike = {
  textures?: TextureManagerLike
  cache?: { tilemap?: CacheLike }
}

type FrameSnapshot = {
  name: string
  sourceIndex: number
  x: number
  y: number
  width: number
  height: number
}

type TextureSnapshot = {
  key: string
  image: unknown
  frames: FrameSnapshot[]
  extruded: boolean
}

type Snapshot = {
  textures: TextureSnapshot[]
  tilemaps: Array<{ key: string; data: unknown }>
}

const SKIP_KEYS = new Set(["__DEFAULT", "__MISSING", "__WHITE", "__NORMAL"])

let snapshot: Snapshot | null = null

function currentGame(): GameLike | null {
  if (typeof window === "undefined") return null
  const probe = (window as unknown as { __ELDORIA_WORLD2D__?: { getGame?: () => GameLike | null } }).__ELDORIA_WORLD2D__
  return probe?.getGame?.() ?? null
}

function usableImage(image: unknown): boolean {
  if (!image || typeof image !== "object") return false
  const img = image as { width?: unknown; height?: unknown; complete?: unknown; naturalWidth?: unknown }
  const w = Number(img.naturalWidth ?? img.width ?? 0)
  const h = Number(img.height ?? 0)
  if (!(w > 0 && h > 0)) return false
  if (img.complete === false) return false
  return true
}

/** Keep decoded textures from the game that is about to be destroyed. */
export function snapshotWorld2dTextures(game: GameLike | null = currentGame()): number {
  if (!game?.textures?.getTextureKeys) return 0
  const textures: TextureSnapshot[] = []
  for (const key of game.textures.getTextureKeys()) {
    if (SKIP_KEYS.has(key) || key.startsWith("world2d-placeholder")) continue
    const texture = game.textures.get(key)
    const sources = texture.source ?? []
    if (sources.length !== 1) continue
    const image = sources[0]?.image ?? texture.getSourceImage?.()
    if (!usableImage(image)) continue
    const frames: FrameSnapshot[] = []
    for (const name of texture.getFrameNames?.(false) ?? []) {
      const frame = texture.frames?.[name]
      if (!frame) continue
      frames.push({
        name,
        sourceIndex: frame.sourceIndex ?? 0,
        x: frame.cutX,
        y: frame.cutY,
        width: frame.cutWidth ?? frame.width,
        height: frame.cutHeight ?? frame.height,
      })
    }
    textures.push({
      key,
      image,
      frames,
      extruded: Boolean((texture as unknown as Record<string, unknown>).__world2dExtruded),
    })
  }
  const tilemaps: Array<{ key: string; data: unknown }> = []
  const cache = game.cache?.tilemap
  if (cache && typeof (cache as unknown as { getKeys?: () => string[] }).getKeys === "function") {
    for (const key of (cache as unknown as { getKeys: () => string[] }).getKeys()) {
      tilemaps.push({ key, data: cache.get(key) })
    }
  }
  snapshot = { textures, tilemaps }
  return textures.length
}

/** Re-register kept textures on the new game. Existing keys are left alone. */
export function restoreWorld2dTextures(game: GameLike | null = currentGame()): number {
  if (!snapshot || !game?.textures?.addImage) return 0
  let restored = 0
  for (const item of snapshot.textures) {
    if (game.textures.exists(item.key)) continue
    try {
      const texture = game.textures.addImage(item.key, item.image)
      if (!texture) continue
      const add = (texture as unknown as { add?: (name: string, sourceIndex: number, x: number, y: number, w: number, h: number) => unknown }).add
      if (add) {
        for (const frame of item.frames) {
          add.call(texture, frame.name, frame.sourceIndex, frame.x, frame.y, frame.width, frame.height)
        }
      }
      if (item.extruded) (texture as unknown as Record<string, unknown>).__world2dExtruded = true
      restored += 1
    } catch {
      /* fall back to a normal load for this key */
    }
  }
  const cache = game.cache?.tilemap
  if (cache) {
    for (const item of snapshot.tilemaps) {
      if (!cache.exists(item.key)) cache.add(item.key, item.data)
    }
  }
  return restored
}

export function clearWorld2dTextureSnapshot(): void {
  snapshot = null
}

export function world2dTextureSnapshotSize(): number {
  return snapshot?.textures.length ?? 0
}
