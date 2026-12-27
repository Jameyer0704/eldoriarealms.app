#!/usr/bin/env node
import { mkdirSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

const FRAME = 64
const framesDir = process.argv.includes("--frames")
  ? process.argv[process.argv.indexOf("--frames") + 1]
  : "/tmp/modb-icons"
const dest = process.argv.includes("--dest")
  ? process.argv[process.argv.indexOf("--dest") + 1]
  : "public/game/sprites/icons"

const PLUM = { r: 42, g: 27, b: 51 }

function grain(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}

async function outlinedIcon(file) {
  const resized = await sharp(file)
    .resize(FRAME, FRAME, { kernel: "lanczos3" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { data, info } = resized
  const out = Buffer.from(data)
  const w = info.width
  const h = info.height
  const alphaAt = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0
    return data[(y * w + x) * 4 + 3]
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (data[i + 3] > 24) {
        const g = (grain(x, y) - 0.5) * 6
        out[i] = Math.max(0, Math.min(255, data[i] * 1.04 + 4 + g))
        out[i + 1] = Math.max(0, Math.min(255, data[i + 1] * 1.01 + 2 + g * 0.85))
        out[i + 2] = Math.max(0, Math.min(255, data[i + 2] * 0.94 + g * 0.7))
        continue
      }
      let edge = false
      for (let oy = -1; oy <= 1 && !edge; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue
          if (alphaAt(x + ox, y + oy) > 40) {
            edge = true
            break
          }
        }
      }
      if (edge) {
        out[i] = PLUM.r
        out[i + 1] = PLUM.g
        out[i + 2] = PLUM.b
        out[i + 3] = 230
      }
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer()
}

mkdirSync(dest, { recursive: true })
const keys = readdirSync(framesDir)
  .filter((name) => name.endsWith(".png"))
  .map((name) => name.replace(/\.png$/, ""))
  .sort()
const columns = 8
const rows = Math.ceil(keys.length / columns)
const frames = {}
const composites = []
for (let i = 0; i < keys.length; i++) {
  const key = keys[i]
  const left = (i % columns) * FRAME
  const top = Math.floor(i / columns) * FRAME
  const buf = await outlinedIcon(path.join(framesDir, `${key}.png`))
  composites.push({ input: buf, left, top })
  frames[key] = {
    frame: { x: left, y: top, w: FRAME, h: FRAME },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: FRAME, h: FRAME },
    sourceSize: { w: FRAME, h: FRAME },
  }
}
await sharp({
  create: {
    width: columns * FRAME,
    height: rows * FRAME,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite(composites)
  .png()
  .toFile(path.join(dest, "item-icons.png"))

writeFileSync(
  path.join(dest, "item-icons.json"),
  JSON.stringify(
    {
      frames,
      meta: {
        app: "eldoria-mod-b",
        image: "item-icons.png",
        format: "RGBA8888",
        size: { w: columns * FRAME, h: rows * FRAME },
        scale: "1",
      },
      frameSize: FRAME,
      columns,
    },
    null,
    2,
  ),
)

const contactTiles = []
for (const key of keys) {
  contactTiles.push(await outlinedIcon(path.join(framesDir, `${key}.png`)))
}
await sharp({
  create: {
    width: columns * 72 + 8,
    height: rows * 72 + 8,
    channels: 4,
    background: { r: 28, g: 36, b: 32, alpha: 255 },
  },
})
  .composite(
    contactTiles.map((input, i) => ({
      input,
      left: 8 + (i % columns) * 72,
      top: 8 + Math.floor(i / columns) * 72,
    })),
  )
  .png()
  .toFile(path.join(dest, "icons-contact-sheet.png"))

console.log(`packed ${keys.length} icons`)
