#!/usr/bin/env node
/**
 * Whisperwood forest + Rivervale west-gate copy.
 * Uses the shipped Rivervale/Harbor 64px tilesets. No new bitmaps.
 * Day tree stamps only: orchard 117/118 + 125/126, pear 119/120 + 127/128.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..")
const outDir = join(root, "public/game/maps")
mkdirSync(outDir, { recursive: true })

const TILE = 64
const COLS = 96
const ROWS = 54
const COLLISION = 288

const GRASS = 1
const GRASS_ALT = 2
const DIRT = 3
const STONE = 34
const GRASS_VAR3 = 33
const WATER = 41
const WATER_B = 42
const WATER_C = 43
const BRIDGE = 177
const BRIDGE_B = 178
const BRIDGE_C = 179
const BANK = 181
const BANK_B = 182
const CRATE = 101
const BARREL = 102
const LANTERN = 104
const BUSH = 123
const SIGN = 124
const STUMP = 109
const FLOWER = 153
const TUFT = 154
const BUSH_B = 155
const PEBBLES = 156
const LEAVES = 157
const REEDS = 264
const ORCHARD = { canopy: [117, 118], trunk: [125, 126] }
const PEAR = { canopy: [119, 120], trunk: [127, 128] }

function hash(x, y, salt = 0) {
  let n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 31, 668265263) ^ Math.imul(salt + 7, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function idx(x, y) {
  return y * COLS + x
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS
}

function keyOf(x, y) {
  return `${x},${y}`
}

function objectAt(id, name, type, tileX, tileY, properties) {
  return {
    id,
    name,
    type,
    x: tileX * TILE,
    y: (tileY + 1) * TILE,
    width: TILE,
    height: TILE,
    rotation: 0,
    visible: true,
    properties: [
      { name: "tile_x", type: "int", value: tileX },
      { name: "tile_y", type: "int", value: tileY },
      ...properties,
    ],
  }
}

function layerData(map, name) {
  return map.layers.find((layer) => layer.name === name).data
}

function openRivervaleWestGate(map) {
  const ground = layerData(map, "ground")
  const decor = layerData(map, "decor")
  const above = layerData(map, "above")
  const collision = layerData(map, "collision")
  const at = (x, y) => y * COLS + x
  // Clear the orchard canopy over the walkable west exit so the Whisperwood gate reads as a road.
  for (let y = 25; y <= 27; y++) {
    for (let x = 0; x <= 6; x++) {
      if (collision[at(x, y)] !== 0) continue
      above[at(x, y)] = 0
      if (decor[at(x, y)] === BUSH) decor[at(x, y)] = 0
      if (y === 26) ground[at(x, y)] = DIRT
    }
  }
  // Paint the walkable orchard approach that already leads north to the town road.
  for (let y = 18; y <= 26; y++) {
    for (const x of [4, 5, 6, 7]) {
      if (x >= COLS || collision[at(x, y)] !== 0) continue
      if (y < 24 && x > 5) continue
      ground[at(x, y)] = DIRT
      above[at(x, y)] = 0
      if (decor[at(x, y)] === BUSH) decor[at(x, y)] = 0
    }
  }
  if (collision[at(4, 25)] === 0) decor[at(4, 25)] = LANTERN
  if (collision[at(5, 27)] === 0) decor[at(5, 27)] = SIGN
}

function cloneRivervale() {
  const map = JSON.parse(readFileSync(join(root, "public/world/maps/rivervale.tmj"), "utf8"))
  openRivervaleWestGate(map)
  const objects = map.layers.find((layer) => layer.name === "objects")
  let nextId = map.nextobjectid ?? objects.objects.length + 1
  const add = (name, type, tileX, tileY, properties) => {
    objects.objects.push(objectAt(nextId, name, type, tileX, tileY, properties))
    nextId += 1
  }
  add("spawn-from-whisperwood", "spawn", 1, 26, [
    { name: "spawnKey", type: "string", value: "from:whisperwood" },
  ])
  add("spawn-west-gate", "spawn", 2, 26, [{ name: "spawnKey", type: "string", value: "west-gate" }])
  add("warp-rivervale-whisperwood", "warp", 0, 26, [
    { name: "toRegionId", type: "string", value: "whisperwood" },
    { name: "toSpawnKey", type: "string", value: "from:rivervale" },
    { name: "label", type: "string", value: "West gate to Whisperwood" },
  ])
  add("poi-west-gate", "poi", 3, 26, [{ name: "label", type: "string", value: "Rivervale west gate" }])
  add("light-west-gate", "light", 4, 25, [{ name: "kind", type: "string", value: "lamp" }])
  map.nextobjectid = nextId
  writeFileSync(join(outDir, "rivervale.tmj"), `${JSON.stringify(map)}\n`)
}

function buildWhisperwood(rivervale) {
  const ground = Array.from({ length: COLS * ROWS }, () => GRASS)
  const decor = Array.from({ length: COLS * ROWS }, () => 0)
  const above = Array.from({ length: COLS * ROWS }, () => 0)
  const collision = Array.from({ length: COLS * ROWS }, () => 0)
  const path = new Set()
  const water = new Set()
  const clearing = new Set()
  const occupied = new Set()
  const reserved = new Set()

  const paintPath = (x, y) => {
    if (!inBounds(x, y)) return
    path.add(keyOf(x, y))
    ground[idx(x, y)] = DIRT
  }

  const paintTrail = (points, wide) => {
    for (const [x, y] of points) {
      paintPath(x, y)
      if (wide) {
        paintPath(x + 1, y)
        paintPath(x, y + 1)
      }
    }
  }

  const eastWest = []
  for (let x = 4; x < COLS; x++) {
    const y = 26 + Math.round(Math.sin(x / 9.5) * 2.4 + Math.sin(x / 21) * 1.2)
    eastWest.push([x, y])
  }
  paintTrail(eastWest, true)

  const northTrail = []
  for (let y = 15; y <= 28; y++) northTrail.push([20 + Math.round(Math.sin(y / 6) * 1.2), y])
  paintTrail(northTrail, false)

  const southTrail = []
  for (let y = 26; y <= 42; y++) southTrail.push([40 + Math.round(Math.sin(y / 5) * 1.1), y])
  paintTrail(southTrail, false)

  const campTrail = []
  for (let x = 20; x <= 42; x++) campTrail.push([x, 40 + Math.round(Math.sin(x / 7))])
  paintTrail(campTrail, false)

  const shrineTrail = []
  for (let x = 62; x <= 92; x++) shrineTrail.push([x, 18 + Math.round(Math.sin(x / 8) * 1.3)])
  paintTrail(shrineTrail, false)
  for (let y = 18; y <= 28; y++) paintTrail([[78, y]], false)

  const addClearing = (cx, cy, radius) => {
    for (let y = cy - radius - 2; y <= cy + radius + 2; y++) {
      for (let x = cx - radius - 2; x <= cx + radius + 2; x++) {
        if (!inBounds(x, y)) continue
        const wobble = (hash(x, y, 18) - 0.5) * 2.8
        const dist = Math.hypot(x - cx, (y - cy) * 1.15) + wobble
        if (dist > radius) continue
        clearing.add(keyOf(x, y))
        if (!path.has(keyOf(x, y))) {
          ground[idx(x, y)] = dist > radius - 1.6 ? GRASS_VAR3 : hash(x, y, 12) > 0.55 ? GRASS : GRASS_ALT
        }
      }
    }
  }
  addClearing(20, 12, 5)
  addClearing(40, 40, 5)
  addClearing(70, 18, 4)
  addClearing(48, 26, 4)
  addClearing(93, 26, 3)

  for (let y = 1; y < ROWS - 1; y++) {
    const cx = 58 + Math.round(Math.sin(y / 5.2) * 5.5 + Math.sin(y / 13) * 2)
    const width = hash(cx, y, 9) > 0.78 ? 1 : 0
    for (let dx = -width; dx <= width; dx++) {
      const x = cx + dx
      if (!inBounds(x, y)) continue
      if (path.has(keyOf(x, y))) {
        ground[idx(x, y)] = BRIDGE
        collision[idx(x, y)] = 0
        continue
      }
      water.add(keyOf(x, y))
      clearing.delete(keyOf(x, y))
      ground[idx(x, y)] = dx === 0 ? WATER : hash(x, y, 9) > 0.5 ? WATER_B : WATER_C
      collision[idx(x, y)] = COLLISION
    }
    for (const bx of [cx - width - 1, cx + width + 1]) {
      if (!inBounds(bx, y) || path.has(keyOf(bx, y)) || water.has(keyOf(bx, y))) continue
      ground[idx(bx, y)] = hash(bx, y, 10) > 0.5 ? BANK : BANK_B
      if (hash(bx, y, 14) > 0.62) decor[idx(bx, y)] = REEDS
    }
  }

  const poolCx = 20
  const poolCy = 12
  for (let y = poolCy - 2; y <= poolCy + 2; y++) {
    for (let x = poolCx - 2; x <= poolCx + 2; x++) {
      if (!inBounds(x, y)) continue
      const dist = Math.hypot(x - poolCx, y - poolCy)
      if (dist <= 1.35) {
        water.add(keyOf(x, y))
        path.delete(keyOf(x, y))
        clearing.add(keyOf(x, y))
        ground[idx(x, y)] = dist < 0.6 ? WATER : WATER_B
        collision[idx(x, y)] = COLLISION
        decor[idx(x, y)] = 0
        above[idx(x, y)] = 0
      } else if (dist <= 2.15 && !path.has(keyOf(x, y))) {
        ground[idx(x, y)] = STONE
      }
    }
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = keyOf(x, y)
      if (path.has(cell) || water.has(cell)) continue
      if (ground[idx(x, y)] === BANK || ground[idx(x, y)] === BANK_B) continue
      const n = hash(Math.floor(x / 4), Math.floor(y / 4), 1)
      const speck = hash(x, y, 2)
      if (n < 0.4) ground[idx(x, y)] = speck > 0.35 ? GRASS : GRASS_ALT
      else if (n < 0.75) ground[idx(x, y)] = speck > 0.4 ? GRASS_VAR3 : GRASS
      else ground[idx(x, y)] = speck > 0.5 ? GRASS_ALT : GRASS_VAR3
      if (clearing.has(cell)) {
        if (hash(x, y, 4) > 0.78) decor[idx(x, y)] = hash(x, y, 5) > 0.5 ? FLOWER : TUFT
        continue
      }
      if (hash(x, y, 4) > 0.93) decor[idx(x, y)] = hash(x, y, 5) > 0.55 ? LEAVES : PEBBLES
      else if (hash(x, y, 6) > 0.97) decor[idx(x, y)] = BUSH_B
    }
  }

  const canPlant = (x, y) => {
    if (!inBounds(x, y) || !inBounds(x + 1, y + 1)) return false
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const tx = x + dx
      const ty = y + dy
      const cell = keyOf(tx, ty)
      if (water.has(cell) || clearing.has(cell) || occupied.has(cell) || reserved.has(cell)) return false
      if (tx <= 0 || ty <= 0 || tx >= COLS - 1 || ty >= ROWS - 1) return false
      if (dy === 1 && path.has(cell)) return false
    }
    return true
  }

  const plant = (x, y, kind) => {
    above[idx(x, y)] = kind.canopy[0]
    above[idx(x + 1, y)] = kind.canopy[1]
    decor[idx(x, y + 1)] = kind.trunk[0]
    decor[idx(x + 1, y + 1)] = kind.trunk[1]
    collision[idx(x, y + 1)] = COLLISION
    collision[idx(x + 1, y + 1)] = COLLISION
    occupied.add(keyOf(x, y))
    occupied.add(keyOf(x + 1, y))
    occupied.add(keyOf(x, y + 1))
    occupied.add(keyOf(x + 1, y + 1))
  }

  const origins = []
  for (let y = 1; y < ROWS - 2; y++) {
    for (let x = 1; x < COLS - 2; x++) origins.push([x, y, hash(x, y, 23)])
  }
  origins.sort((a, b) => a[2] - b[2])
  for (const [x, y] of origins) {
    const grove = hash(Math.floor(x / 6), Math.floor(y / 5), 30)
    const edge = x < 7 || y < 5 || x > COLS - 9 || y > ROWS - 7
    const keep = edge ? 0.02 : grove > 0.55 ? 0.03 : grove > 0.32 ? 0.12 : 0.28
    if (hash(x, y, 11) < keep) continue
    if (!canPlant(x, y)) continue
    plant(x, y, hash(x, y, 24) > 0.42 ? ORCHARD : PEAR)
  }

  for (let y = 2; y < ROWS - 2; y++) {
    for (let x = 2; x < COLS - 2; x++) {
      const cell = keyOf(x, y)
      if (path.has(cell) || water.has(cell) || occupied.has(cell) || clearing.has(cell)) continue
      if (decor[idx(x, y)] || above[idx(x, y)]) continue
      if (hash(x, y, 27) > 0.9) {
        decor[idx(x, y)] = hash(x, y, 28) > 0.5 ? BUSH : BUSH_B
        if (hash(x, y, 29) > 0.55) collision[idx(x, y)] = COLLISION
      }
    }
  }

  const placeProp = (x, y, gid, block = false) => {
    if (!inBounds(x, y) || water.has(keyOf(x, y))) return
    decor[idx(x, y)] = gid
    above[idx(x, y)] = 0
    reserved.add(keyOf(x, y))
    if (block) collision[idx(x, y)] = COLLISION
    else collision[idx(x, y)] = 0
  }

  placeProp(22, 13, LANTERN)
  placeProp(18, 13, STUMP)
  placeProp(38, 39, CRATE, true)
  placeProp(42, 39, BARREL, true)
  placeProp(41, 41, SIGN)
  placeProp(40, 38, LANTERN)
  placeProp(70, 17, SIGN)
  placeProp(69, 19, LANTERN)
  placeProp(93, 25, LANTERN)
  placeProp(93, 27, SIGN)

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1
      const eastGate = x === COLS - 1 && y >= 25 && y <= 27
      if (edge && !eastGate) {
        collision[idx(x, y)] = COLLISION
        if (!water.has(keyOf(x, y)) && !path.has(keyOf(x, y))) {
          ground[idx(x, y)] = hash(x, y, 1) > 0.5 ? GRASS_ALT : GRASS
        }
      }
      if (eastGate) {
        collision[idx(x, y)] = 0
        ground[idx(x, y)] = DIRT
        decor[idx(x, y)] = 0
        above[idx(x, y)] = 0
        path.add(keyOf(x, y))
      }
    }
  }

  for (const cell of path) {
    const [x, y] = cell.split(",").map(Number)
    collision[idx(x, y)] = 0
    if (decor[idx(x, y)] === BUSH || decor[idx(x, y)] === BUSH_B) decor[idx(x, y)] = 0
  }

  const ford = new Set()
  for (const cell of path) {
    const [x, y] = cell.split(",").map(Number)
    const touchesBrook = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0, 2],
      [0, -2],
    ].some(([dx, dy]) => water.has(keyOf(x + dx, y + dy)))
    if (touchesBrook) ford.add(cell)
  }
  for (const cell of [...ford]) {
    const [x, y] = cell.split(",").map(Number)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = keyOf(x + dx, y + dy)
      if (path.has(next)) ford.add(next)
    }
  }
  const brook = new Set(water)
  for (const cell of ford) {
    const [x, y] = cell.split(",").map(Number)
    if (!inBounds(x, y)) continue
    const nearBrook = [-2, -1, 0, 1, 2].some(
      (dy) => brook.has(keyOf(x, y + dy)) || brook.has(keyOf(x + 1, y + dy)) || brook.has(keyOf(x - 1, y + dy)),
    )
    if (!nearBrook && !brook.has(cell)) continue
    ground[idx(x, y)] = hash(x, y, 41) > 0.66 ? BRIDGE_C : hash(x, y, 42) > 0.5 ? BRIDGE_B : BRIDGE
    collision[idx(x, y)] = 0
    decor[idx(x, y)] = 0
    water.delete(cell)
  }

  for (let y = poolCy - 2; y <= poolCy + 2; y++) {
    for (let x = poolCx - 2; x <= poolCx + 2; x++) {
      if (!inBounds(x, y)) continue
      const dist = Math.hypot(x - poolCx, y - poolCy)
      if (dist <= 1.35) {
        water.add(keyOf(x, y))
        path.delete(keyOf(x, y))
        ground[idx(x, y)] = dist < 0.6 ? WATER : WATER_B
        collision[idx(x, y)] = COLLISION
        decor[idx(x, y)] = 0
        above[idx(x, y)] = 0
      } else if (dist <= 2.15) {
        ground[idx(x, y)] = STONE
        collision[idx(x, y)] = 0
        if (decor[idx(x, y)] === BUSH || decor[idx(x, y)] === BUSH_B) decor[idx(x, y)] = 0
      }
    }
  }

  const walkable = (x, y) => inBounds(x, y) && collision[idx(x, y)] === 0
  const flood = (sx, sy) => {
    const seen = new Set()
    const queue = [[sx, sy]]
    seen.add(keyOf(sx, sy))
    while (queue.length) {
      const [x, y] = queue.pop()
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx
        const ny = y + dy
        const cell = keyOf(nx, ny)
        if (!walkable(nx, ny) || seen.has(cell)) continue
        seen.add(cell)
        queue.push([nx, ny])
      }
    }
    return seen
  }

  const carveTo = (tx, ty, seen) => {
    let x = 48
    let y = 26
    const step = () => {
      path.add(keyOf(x, y))
      ground[idx(x, y)] = DIRT
      collision[idx(x, y)] = 0
      if (decor[idx(x, y)] === ORCHARD.trunk[0] || decor[idx(x, y)] === ORCHARD.trunk[1] || decor[idx(x, y)] === PEAR.trunk[0] || decor[idx(x, y)] === PEAR.trunk[1]) {
        decor[idx(x, y)] = 0
      }
      seen.add(keyOf(x, y))
    }
    while (x !== tx) {
      x += tx > x ? 1 : -1
      step()
    }
    while (y !== ty) {
      y += ty > y ? 1 : -1
      step()
    }
  }

  const required = [
    [48, 26],
    [94, 26],
    [20, 14],
    [40, 39],
    [95, 26],
    [20, 14],
    [40, 40],
    [70, 18],
  ]
  let seen = flood(48, 26)
  for (const [x, y] of required) {
    if (!walkable(x, y) || !seen.has(keyOf(x, y))) {
      collision[idx(x, y)] = 0
      carveTo(x, y, seen)
      seen = flood(48, 26)
    }
  }

  const objects = []
  let nextId = 1
  const add = (name, type, tileX, tileY, properties) => {
    objects.push(objectAt(nextId, name, type, tileX, tileY, properties))
    nextId += 1
  }
  add("spawn-default", "spawn", 48, 26, [{ name: "spawnKey", type: "string", value: "default" }])
  add("spawn-from-rivervale", "spawn", 94, 26, [
    { name: "spawnKey", type: "string", value: "from:rivervale" },
  ])
  add("spawn-moonwell", "spawn", 20, 14, [{ name: "spawnKey", type: "string", value: "moonwell" }])
  add("spawn-hunter-camp", "spawn", 40, 39, [{ name: "spawnKey", type: "string", value: "hunter-camp" }])
  add("warp-whisperwood-rivervale", "warp", 95, 26, [
    { name: "toRegionId", type: "string", value: "rivervale" },
    { name: "toSpawnKey", type: "string", value: "from:whisperwood" },
    { name: "label", type: "string", value: "East gate to Rivervale" },
  ])
  add("poi-moonwell", "poi", 20, 14, [{ name: "label", type: "string", value: "Moonwell" }])
  add("poi-hunter-camp", "poi", 40, 40, [{ name: "label", type: "string", value: "Hunter camp" }])
  add("poi-whisper-shrine", "poi", 70, 18, [{ name: "label", type: "string", value: "Whisper shrine" }])
  add("light-moonwell", "light", 20, 13, [{ name: "kind", type: "string", value: "lamp" }])
  add("light-east-gate", "light", 93, 26, [{ name: "kind", type: "string", value: "torch" }])
  add("light-hunter-camp", "light", 40, 38, [{ name: "kind", type: "string", value: "torch" }])
  add("light-shrine", "light", 69, 19, [{ name: "kind", type: "string", value: "lamp" }])

  const layer = (id, name, data, extra = {}) => ({
    id,
    name,
    type: "tilelayer",
    width: COLS,
    height: ROWS,
    x: 0,
    y: 0,
    opacity: 1,
    visible: true,
    data,
    ...extra,
  })

  return {
    compressionlevel: -1,
    height: ROWS,
    infinite: false,
    layers: [
      layer(1, "ground", ground),
      layer(2, "decor", decor),
      layer(3, "collision", collision, { opacity: 0.35, visible: false }),
      layer(4, "above", above),
      {
        id: 5,
        name: "objects",
        type: "objectgroup",
        draworder: "topdown",
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        objects,
      },
    ],
    nextlayerid: 6,
    nextobjectid: nextId,
    orientation: "orthogonal",
    renderorder: "right-down",
    tiledversion: rivervale.tiledversion ?? "1.11.0",
    tileheight: TILE,
    tilesets: rivervale.tilesets,
    tilewidth: TILE,
    type: "map",
    version: rivervale.version ?? "1.10",
    width: COLS,
  }
}

cloneRivervale()
const rivervale = JSON.parse(readFileSync(join(root, "public/world/maps/rivervale.tmj"), "utf8"))
writeFileSync(join(outDir, "whisperwood.tmj"), `${JSON.stringify(buildWhisperwood(rivervale))}\n`)
console.log("wrote public/game/maps/rivervale.tmj and whisperwood.tmj")
