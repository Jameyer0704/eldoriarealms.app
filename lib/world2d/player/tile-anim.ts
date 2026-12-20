export type TileAnimFrame = {
  gid: number
  duration: number
}

export type AnimatedTileCell = {
  layerName: string
  col: number
  row: number
  frames: TileAnimFrame[]
}

type TilesetAnimJson = {
  firstgid?: number
  tiles?: Array<{
    id: number
    animation?: Array<{ tileid: number; duration: number }>
  }>
}

type TileLayerAnimJson = {
  name: string
  type: string
  width?: number
  height?: number
  data?: number[]
}

type MapAnimJson = {
  width: number
  height: number
  tilesets: TilesetAnimJson[]
  layers: TileLayerAnimJson[]
}

function animationIndex(map: MapAnimJson): Map<number, TileAnimFrame[]> {
  const byGid = new Map<number, TileAnimFrame[]>()
  for (const tileset of map.tilesets) {
    const firstgid = tileset.firstgid ?? 1
    for (const tile of tileset.tiles ?? []) {
      if (!tile.animation?.length) continue
      const frames = tile.animation.map((frame) => ({
        gid: firstgid + frame.tileid,
        duration: frame.duration,
      }))
      for (const frame of frames) byGid.set(frame.gid, frames)
      byGid.set(firstgid + tile.id, frames)
    }
  }
  return byGid
}

export function collectAnimatedTileCells(map: MapAnimJson): AnimatedTileCell[] {
  const animations = animationIndex(map)
  if (animations.size === 0) return []
  const cells: AnimatedTileCell[] = []
  for (const layer of map.layers) {
    if (layer.type !== "tilelayer" || !layer.data) continue
    const cols = layer.width ?? map.width
    const rows = layer.height ?? map.height
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const gid = layer.data[row * cols + col] ?? 0
        const frames = animations.get(gid)
        if (!frames) continue
        cells.push({ layerName: layer.name, col, row, frames })
      }
    }
  }
  return cells
}

export function animatedGidAt(frames: readonly TileAnimFrame[], elapsedMs: number): number {
  if (frames.length === 0) return 0
  const cycle = frames.reduce((sum, frame) => sum + Math.max(1, frame.duration), 0)
  let t = ((elapsedMs % cycle) + cycle) % cycle
  for (const frame of frames) {
    const duration = Math.max(1, frame.duration)
    if (t < duration) return frame.gid
    t -= duration
  }
  return frames[frames.length - 1]!.gid
}
