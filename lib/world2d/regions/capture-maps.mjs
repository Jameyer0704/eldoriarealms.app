#!/usr/bin/env node
/** Headless Tiled composite for visual QA. Engine-neutral PNG output. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import sharp from "sharp"

const root = process.cwd()
const outDir = process.argv[2] || "/opt/cursor/artifacts"
mkdirSync(outDir, { recursive: true })

const TILE = 64
const SCALE = 0.5

function loadMap(name) {
  return JSON.parse(readFileSync(join(root, "public/game/maps", `${name}.tmj`), "utf8"))
}

function tilesetForGid(map, gid) {
  const clean = gid & 0x1fffffff
  if (!clean) return null
  let chosen = null
  for (const tileset of [...map.tilesets].sort((a, b) => a.firstgid - b.firstgid)) {
    if (tileset.firstgid <= clean) chosen = tileset
  }
  if (!chosen) return null
  const frame = clean - chosen.firstgid
  if (frame < 0 || frame >= chosen.tilecount) return null
  const col = frame % chosen.columns
  const row = Math.floor(frame / chosen.columns)
  return {
    image: join(root, "public", chosen.image.replace(/^\//, "")),
    left: col * chosen.tilewidth,
    top: row * chosen.tileheight,
  }
}

async function composite(map) {
  const width = Math.round(map.width * TILE * SCALE)
  const height = Math.round(map.height * TILE * SCALE)
  const layers = ["ground", "decor", "above"]
  const composites = []
  const cache = new Map()
  for (const layerName of layers) {
    const layer = map.layers.find((entry) => entry.name === layerName)
    if (!layer?.data) continue
    for (let i = 0; i < layer.data.length; i++) {
      const gid = layer.data[i]
      if (!gid) continue
      const src = tilesetForGid(map, gid)
      if (!src) continue
      const key = `${src.image}:${src.left}:${src.top}`
      let tile = cache.get(key)
      if (!tile) {
        tile = await sharp(src.image)
          .extract({ left: src.left, top: src.top, width: TILE, height: TILE })
          .resize(Math.round(TILE * SCALE), Math.round(TILE * SCALE), { kernel: "lanczos3" })
          .png()
          .toBuffer()
        cache.set(key, tile)
      }
      const col = i % map.width
      const row = Math.floor(i / map.width)
      composites.push({
        input: tile,
        left: Math.round(col * TILE * SCALE),
        top: Math.round(row * TILE * SCALE),
      })
    }
  }
  return sharp({
    create: { width, height, channels: 4, background: { r: 18, g: 28, b: 22, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toBuffer()
}

async function applyOverlay(buffer, overlayFile, alpha) {
  const image = sharp(buffer)
  const { width, height } = await image.metadata()
  const overlay = await sharp(join(root, "public/world/overlays", overlayFile))
    .resize(width, height)
    .ensureAlpha()
    .png()
    .toBuffer()
  const faded = await sharp(overlay)
    .composite([
      {
        input: Buffer.from([255, 255, 255, Math.round(alpha * 255)]),
        raw: { width: 1, height: 1, channels: 4 },
        tile: true,
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer()
  return sharp(buffer).composite([{ input: faded, blend: "multiply" }]).png().toBuffer()
}

async function cropView(buffer, tileX, tileY, tilesW, tilesH) {
  const left = Math.max(0, Math.round(tileX * TILE * SCALE))
  const top = Math.max(0, Math.round(tileY * TILE * SCALE))
  return sharp(buffer)
    .extract({
      left,
      top,
      width: Math.round(tilesW * TILE * SCALE),
      height: Math.round(tilesH * TILE * SCALE),
    })
    .png()
    .toBuffer()
}

const rivervale = await composite(loadMap("rivervale"))
const whisperwood = await composite(loadMap("whisperwood"))
const harbor = await composite(loadMap("harbor_estuary"))
const saltcrypt = await composite(loadMap("saltcrypt"))
const dusk = await applyOverlay(whisperwood, "overlay-dusk-tint-v1.png", 0.55)
const night = await applyOverlay(whisperwood, "overlay-night-tint-v1.png", 0.72)
const saltcryptNight = await applyOverlay(saltcrypt, "overlay-night-tint-v1.png", 0.72)
writeFileSync(join(outDir, "world-rivervale-afternoon.png"), rivervale)
writeFileSync(join(outDir, "world-whisperwood-afternoon.png"), whisperwood)
writeFileSync(join(outDir, "world-whisperwood-dusk.png"), dusk)
writeFileSync(join(outDir, "world-whisperwood-night.png"), night)
writeFileSync(join(outDir, "world-harbor-afternoon.png"), harbor)
writeFileSync(join(outDir, "world-saltcrypt-afternoon.png"), saltcrypt)
writeFileSync(join(outDir, "world-saltcrypt-night.png"), saltcryptNight)
writeFileSync(join(outDir, "world-whisperwood-trail-view.png"), await cropView(whisperwood, 42, 18, 24, 16))
writeFileSync(join(outDir, "world-whisperwood-moonwell-view.png"), await cropView(whisperwood, 10, 4, 22, 16))
writeFileSync(join(outDir, "world-rivervale-west-gate-view.png"), await cropView(rivervale, 0, 18, 24, 16))
writeFileSync(join(outDir, "world-saltcrypt-nave-view.png"), await cropView(saltcrypt, 28, 10, 40, 28))
writeFileSync(join(outDir, "world-saltcrypt-court-view.png"), await cropView(saltcrypt, 20, 28, 40, 24))
writeFileSync(join(outDir, "world-harbor-quay-view.png"), await cropView(harbor, 30, 18, 28, 18))
writeFileSync(join(outDir, "world-harbor-coast-boat-view.png"), await cropView(harbor, 70, 0, 24, 12))
writeFileSync(join(outDir, "world-rivervale-saltcrypt-stair-view.png"), await cropView(rivervale, 52, 0, 14, 10))
writeFileSync(join(outDir, "world-whisperwood-south-shore-view.png"), await cropView(whisperwood, 36, 38, 24, 16))

const contact = await sharp({
  create: { width: 1536, height: 864, channels: 4, background: { r: 12, g: 16, b: 14, alpha: 1 } },
})
  .composite([
    { input: await sharp(rivervale).resize(768, 432).png().toBuffer(), left: 0, top: 0 },
    { input: await sharp(whisperwood).resize(768, 432).png().toBuffer(), left: 768, top: 0 },
    { input: await sharp(harbor).resize(768, 432).png().toBuffer(), left: 0, top: 432 },
    { input: await sharp(saltcrypt).resize(768, 432).png().toBuffer(), left: 768, top: 432 },
  ])
  .png()
  .toBuffer()
writeFileSync(join(outDir, "world-regions-contact-sheet.png"), contact)
writeFileSync(join(outDir, "world-slice-contact-sheet.png"), contact)
console.log(`wrote captures to ${outDir}`)
