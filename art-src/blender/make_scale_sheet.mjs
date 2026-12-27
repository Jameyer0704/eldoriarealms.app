#!/usr/bin/env node
/** Contact sheets: player, slice creatures, and icons against Rivervale terrain. */
import { mkdirSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

const dest = process.argv.includes("--dest")
  ? process.argv[process.argv.indexOf("--dest") + 1]
  : "/opt/cursor/artifacts"

mkdirSync(dest, { recursive: true })

const TILE = 64
const terrain = "public/world/tilesets/v1.4/rivervale-harbor/terrain.png"

async function tile(id) {
  const col = id % 8
  const row = Math.floor(id / 8)
  return sharp(terrain)
    .extract({ left: col * TILE, top: row * TILE, width: TILE, height: TILE })
    .png()
    .toBuffer()
}

async function grassPatch(cols, rows) {
  const grass = await tile(0)
  const grassAlt = await tile(1)
  const composites = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      composites.push({
        input: (x + y) % 3 === 0 ? grassAlt : grass,
        left: x * TILE,
        top: y * TILE,
      })
    }
  }
  return sharp({
    create: {
      width: cols * TILE,
      height: rows * TILE,
      channels: 4,
      background: { r: 36, g: 48, b: 32, alpha: 255 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer()
}

const player = await sharp("public/world/sprites/v1.1/player-idle.png")
  .extract({ left: 0, top: 0, width: 64, height: 96 })
  .png()
  .toBuffer()
const wolf = await sharp("public/game/sprites/creatures/wolf.png")
  .extract({ left: 0, top: 0, width: 96, height: 96 })
  .png()
  .toBuffer()
const goblin = await sharp("public/game/sprites/creatures/goblin.png")
  .extract({ left: 0, top: 0, width: 96, height: 96 })
  .png()
  .toBuffer()
const wolfSide = await sharp("public/game/sprites/creatures/wolf.png")
  .extract({ left: 0, top: 5 * 96, width: 96, height: 96 })
  .png()
  .toBuffer()

const playerHalf = await sharp(player).resize(32, 48, { kernel: "nearest" }).png().toBuffer()
const wolfHalf = await sharp(wolf).resize(48, 48, { kernel: "nearest" }).png().toBuffer()
const goblinHalf = await sharp(goblin).resize(48, 48, { kernel: "nearest" }).png().toBuffer()
const wolfSideHalf = await sharp(wolfSide).resize(48, 48, { kernel: "nearest" }).png().toBuffer()

const authoredGround = await grassPatch(8, 3)
const displayGround = await sharp(await grassPatch(8, 3))
  .resize(8 * 32, 3 * 32, { kernel: "nearest" })
  .png()
  .toBuffer()

await sharp({
  create: { width: 560, height: 420, channels: 4, background: { r: 22, g: 18, b: 16, alpha: 255 } },
})
  .composite([
    { input: authoredGround, left: 24, top: 20 },
    { input: player, left: 48, top: 68 },
    { input: wolf, left: 140, top: 68 },
    { input: wolfSide, left: 250, top: 68 },
    { input: goblin, left: 380, top: 68 },
    { input: displayGround, left: 24, top: 240 },
    { input: playerHalf, left: 48, top: 272 },
    { input: wolfHalf, left: 110, top: 272 },
    { input: wolfSideHalf, left: 180, top: 272 },
    { input: goblinHalf, left: 250, top: 272 },
  ])
  .png()
  .toFile(path.join(dest, "modb-scale-vs-player.png"))

async function animStrip(sheetPath, outName) {
  const gap = 6
  const frame = 96
  const composites = []
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      const buf = await sharp(sheetPath)
        .extract({ left: col * frame, top: row * frame, width: frame, height: frame })
        .png()
        .toBuffer()
      composites.push({
        input: buf,
        left: gap + col * (frame + gap),
        top: gap + row * (frame + gap),
      })
    }
  }
  await sharp({
    create: {
      width: gap + 4 * (frame + gap),
      height: gap + 5 * (frame + gap),
      channels: 4,
      background: { r: 28, g: 36, b: 32, alpha: 255 },
    },
  })
    .composite(composites)
    .png()
    .toFile(path.join(dest, outName))
}

await animStrip("public/game/sprites/creatures/wolf.png", "modb-wolf-down-anims.png")
await animStrip("public/game/sprites/creatures/goblin.png", "modb-goblin-down-anims.png")

console.log(dest)
