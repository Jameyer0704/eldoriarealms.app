#!/usr/bin/env node
import sharp from "sharp"
import fs from "node:fs"
import path from "node:path"

const root = path.join(process.cwd(), "public/world")
fs.mkdirSync(path.join(root, "tiles"), { recursive: true })
fs.mkdirSync(path.join(root, "sprites"), { recursive: true })

const colors = [
  [40, 44, 52],
  [72, 110, 72],
  [52, 88, 120],
  [100, 100, 108],
  [200, 160, 80],
]

async function tileset() {
  const tile = 64
  const tiles = colors.length
  const buf = Buffer.alloc(tile * tiles * tile * 4)
  for (let i = 0; i < tiles; i++) {
    const [r, g, b] = colors[i]
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const px = i * tile + x
        const idx = (y * tile * tiles + px) * 4
        buf[idx] = r
        buf[idx + 1] = g
        buf[idx + 2] = b
        buf[idx + 3] = 255
      }
    }
  }
  await sharp(buf, { raw: { width: tile * tiles, height: tile, channels: 4 } })
    .png()
    .toFile(path.join(root, "tiles/eldoria-placeholder.png"))
}

async function playerSheet() {
  const fw = 64
  const fh = 96
  const cols = 4
  const rows = 4
  const buf = Buffer.alloc(fw * cols * fh * rows * 4)
  const dirTint = [
    [120, 180, 255],
    [180, 120, 255],
    [120, 220, 180],
    [255, 180, 120],
  ]
  for (let row = 0; row < rows; row++) {
    const [r, g, b] = dirTint[row]
    for (let frame = 0; frame < cols; frame++) {
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          const px = frame * fw + x
          const py = row * fh + y
          const idx = (py * fw * cols + px) * 4
          const body = y > 32 && x > 16 && x < 48
          buf[idx] = body ? r : 0
          buf[idx + 1] = body ? g : 0
          buf[idx + 2] = body ? b : 0
          buf[idx + 3] = body ? 255 : 0
        }
      }
    }
  }
  await sharp(buf, { raw: { width: fw * cols, height: fh * rows, channels: 4 } })
    .png()
    .toFile(path.join(root, "sprites/player-walk.png"))
}

async function npcMarker() {
  const buf = Buffer.alloc(64 * 96 * 4)
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 64; x++) {
      const idx = (y * 64 + x) * 4
      const body = y > 28 && x > 14 && x < 50
      buf[idx] = body ? 220 : 0
      buf[idx + 1] = body ? 140 : 0
      buf[idx + 2] = body ? 90 : 0
      buf[idx + 3] = body ? 255 : 0
    }
  }
  await sharp(buf, { raw: { width: 64, height: 96, channels: 4 } })
    .png()
    .toFile(path.join(root, "sprites/npc-marker.png"))
}

await tileset()
await playerSheet()
await npcMarker()
console.log("world2d placeholders written to public/world/")