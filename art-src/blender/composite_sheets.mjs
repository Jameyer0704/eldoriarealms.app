#!/usr/bin/env node
/** Downscale Blender frames, add a plum outline, and pack engine-neutral PNG sheets. */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

const FRAME = 96
const DIRECTIONS = ["down", "left", "right", "up"]
const ANIMS = ["idle", "move", "attack", "hurt", "death"]
const FRAMES = 4
const PLUM = { r: 42, g: 27, b: 51 }

function parseArgs(argv) {
  const out = { frames: "/tmp/modb-frames", dest: "public/game/sprites/creatures" }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--frames") out.frames = argv[++i]
    if (argv[i] === "--dest") out.dest = argv[++i]
  }
  return out
}

function grain(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}

async function outlinedFrame(file) {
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
        // Warm lantern grade plus a light painted grain so the sheets sit with Rivervale paint.
        const g = (grain(x, y) - 0.5) * 7
        const r = data[i] * 1.04 + 4
        const gv = data[i + 1] * 1.01 + 2
        const b = data[i + 2] * 0.94
        out[i] = Math.max(0, Math.min(255, r + g))
        out[i + 1] = Math.max(0, Math.min(255, gv + g * 0.85))
        out[i + 2] = Math.max(0, Math.min(255, b + g * 0.7))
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

async function packCreature(id, framesDir, destDir) {
  const cols = FRAMES
  const rows = DIRECTIONS.length * ANIMS.length
  const composites = []
  let index = 0
  for (const direction of DIRECTIONS) {
    for (const anim of ANIMS) {
      for (let frame = 0; frame < FRAMES; frame++) {
        const file = path.join(framesDir, id, `${direction}_${anim}_${frame}.png`)
        const buf = await outlinedFrame(file)
        composites.push({
          input: buf,
          left: (index % cols) * FRAME,
          top: Math.floor(index / cols) * FRAME,
        })
        index++
      }
    }
  }
  const sheetPath = path.join(destDir, `${id}.png`)
  await sharp({
    create: {
      width: cols * FRAME,
      height: rows * FRAME,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(sheetPath)
  return sheetPath
}

async function contactSheet(ids, destDir) {
  const tile = 96
  const gap = 8
  const cols = DIRECTIONS.length + ANIMS.length
  const rows = ids.length * 2
  const composites = []
  for (let row = 0; row < ids.length; row++) {
    const sheet = path.join(destDir, `${ids[row]}.png`)
    for (let d = 0; d < DIRECTIONS.length; d++) {
      const idleRow = d * ANIMS.length
      const buf = await sharp(sheet)
        .extract({ left: 0, top: idleRow * FRAME, width: FRAME, height: FRAME })
        .png()
        .toBuffer()
      composites.push({ input: buf, left: gap + d * (tile + gap), top: gap + row * 2 * (tile + gap) })
    }
    for (let a = 0; a < ANIMS.length; a++) {
      const buf = await sharp(sheet)
        .extract({ left: 2 * FRAME, top: a * FRAME, width: FRAME, height: FRAME })
        .png()
        .toBuffer()
      composites.push({
        input: buf,
        left: gap + a * (tile + gap),
        top: gap + (row * 2 + 1) * (tile + gap),
      })
    }
  }
  const width = gap + cols * (tile + gap)
  const height = gap + rows * (tile + gap)
  const out = path.join(destDir, "creatures-contact-sheet.png")
  await sharp({
    create: { width, height, channels: 4, background: { r: 28, g: 36, b: 32, alpha: 255 } },
  })
    .composite(composites)
    .png()
    .toFile(out)
  return out
}

const args = parseArgs(process.argv.slice(2))
mkdirSync(args.dest, { recursive: true })
const ids = readdirSync(args.frames, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
  .map((entry) => entry.name)
  .sort()
const packed = []
for (const id of ids) {
  packed.push(await packCreature(id, args.frames, args.dest))
}
const contact = await contactSheet(ids, args.dest)
writeFileSync(
  path.join(args.dest, "creatures-atlas.json"),
  JSON.stringify(
    {
      frameWidth: FRAME,
      frameHeight: FRAME,
      columns: FRAMES,
      directions: DIRECTIONS,
      anims: ANIMS,
      framesPerAnim: FRAMES,
      origin: { x: 0.5, y: 1 },
      displayScale: 0.5,
      creatures: ids,
    },
    null,
    2,
  ),
)
console.log(JSON.stringify({ packed, contact }, null, 2))
