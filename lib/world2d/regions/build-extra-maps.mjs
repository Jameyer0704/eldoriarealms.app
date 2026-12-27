#!/usr/bin/env node
/**
 * Harbor copy, Saltcrypt ruin, and the extra region gates.
 * Reuses shipped Rivervale/Harbor tilesets. No new bitmaps.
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
const GRASS_VAR3 = 33
const COBBLE = 34
const COBBLE_B = 35
const WATER = 41
const WATER_B = 42
const WATER_C = 43
const ROOF_RIDGE = 61
const ROOF_MID = 62
const ROOF_EAVE = 63
const ROOF_L = 64
const ROOF_R = 65
const ROOF_TL = 66
const ROOF_TR = 67
const GARDEN_WALL = 68
const WALL_L = 85
const WALL = 86
const WALL_R = 87
const DOOR_TOP = 88
const DOOR_BOT = 89
const WALL_BASE = 91
const VAULT = 92
const CRATE = 101
const BARREL = 102
const LAMP_TOP = 103
const LANTERN = 104
const BOAT_L = 113
const BOAT_R = 114
const BUSH = 123
const TREATY = 124
const SIGN = 131
const FLAGSTONE = 135
const FLAGSTONE_DAMP = 136
const INT_WALL_TOP = 139
const INT_WALL_BASE = 140
const STAIRS = 142
const FLOWER = 153
const TUFT = 154
const BUSH_B = 155
const PEBBLES = 156
const LEAVES = 157
const ORCHARD = { canopy: [117, 118], trunk: [125, 126] }
const PEAR = { canopy: [119, 120], trunk: [127, 128] }

function idx(x, y) {
  return y * COLS + x
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS
}

function hash(x, y, salt = 0) {
  let n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 31, 668265263) ^ Math.imul(salt + 7, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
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
  return map.layers.find((layer) => layer.name === name)
}

function walkable(map, x, y) {
  const collision = layerData(map, "collision").data
  return inBounds(x, y) && collision[idx(x, y)] === 0
}

function addObject(map, name, type, tileX, tileY, properties) {
  const objects = layerData(map, "objects")
  const id = map.nextobjectid ?? objects.objects.length + 1
  objects.objects.push(objectAt(id, name, type, tileX, tileY, properties))
  map.nextobjectid = id + 1
}

function writeHarbor() {
  const map = JSON.parse(readFileSync(join(root, "public/world/maps/harbor_estuary.tmj"), "utf8"))
  addObject(map, "spawn-quay", "spawn", 40, 26, [{ name: "spawnKey", type: "string", value: "quay" }])
  addObject(map, "spawn-market", "spawn", 20, 16, [{ name: "spawnKey", type: "string", value: "market" }])
  addObject(map, "spawn-from-whisperwood", "spawn", 76, 4, [
    { name: "spawnKey", type: "string", value: "from:whisperwood" },
  ])
  addObject(map, "warp-harbor-whisperwood", "warp", 77, 4, [
    { name: "toRegionId", type: "string", value: "whisperwood" },
    { name: "toSpawnKey", type: "string", value: "from:harbor_estuary" },
    { name: "label", type: "string", value: "Coast boat to Whisperwood" },
  ])
  addObject(map, "poi-lantern-quay", "poi", 45, 28, [{ name: "label", type: "string", value: "Lantern Quay" }])
  const decor = layerData(map, "decor").data
  if (!decor[idx(78, 4)]) decor[idx(78, 4)] = BOAT_L
  if (!decor[idx(79, 4)]) decor[idx(79, 4)] = BOAT_R
  writeFileSync(join(outDir, "harbor_estuary.tmj"), `${JSON.stringify(map)}\n`)
}

function writeWhisperwoodHarborGate() {
  const map = JSON.parse(readFileSync(join(outDir, "whisperwood.tmj"), "utf8"))
  const ground = layerData(map, "ground").data
  const decor = layerData(map, "decor").data
  const above = layerData(map, "above").data
  const collision = layerData(map, "collision").data
  for (let y = 48; y <= 53; y++) {
    for (let x = 46; x <= 50; x++) {
      ground[idx(x, y)] = DIRT
      decor[idx(x, y)] = 0
      above[idx(x, y)] = 0
      collision[idx(x, y)] = 0
    }
  }
  decor[idx(47, 50)] = LANTERN
  decor[idx(49, 50)] = SIGN
  addObject(map, "spawn-from-harbor", "spawn", 48, 51, [
    { name: "spawnKey", type: "string", value: "from:harbor_estuary" },
  ])
  addObject(map, "warp-whisperwood-harbor", "warp", 48, 53, [
    { name: "toRegionId", type: "string", value: "harbor_estuary" },
    { name: "toSpawnKey", type: "string", value: "from:whisperwood" },
    { name: "label", type: "string", value: "South path to the Harbor coast" },
  ])
  addObject(map, "poi-south-shore", "poi", 48, 50, [{ name: "label", type: "string", value: "Whisperwood south shore" }])
  writeFileSync(join(outDir, "whisperwood.tmj"), `${JSON.stringify(map)}\n`)
}

function writeRivervaleSaltcryptGate() {
  const map = JSON.parse(readFileSync(join(outDir, "rivervale.tmj"), "utf8"))
  const ground = layerData(map, "ground").data
  const decor = layerData(map, "decor").data
  const above = layerData(map, "above").data
  for (let y = 0; y <= 5; y++) {
    for (const x of [55, 56, 57, 58]) {
      if (!walkable(map, x, y)) continue
      ground[idx(x, y)] = y <= 2 ? COBBLE : DIRT
      above[idx(x, y)] = 0
      if (decor[idx(x, y)] === BUSH) decor[idx(x, y)] = 0
    }
  }
  if (walkable(map, 55, 2)) decor[idx(55, 2)] = LANTERN
  if (walkable(map, 58, 3)) decor[idx(58, 3)] = SIGN
  else if (walkable(map, 56, 3)) decor[idx(56, 3)] = SIGN
  addObject(map, "spawn-from-saltcrypt", "spawn", 56, 2, [
    { name: "spawnKey", type: "string", value: "from:saltcrypt" },
  ])
  addObject(map, "warp-rivervale-saltcrypt", "warp", 56, 1, [
    { name: "toRegionId", type: "string", value: "saltcrypt" },
    { name: "toSpawnKey", type: "string", value: "from:rivervale" },
    { name: "label", type: "string", value: "North stair to Saltcrypt" },
  ])
  addObject(map, "poi-saltcrypt-stair", "poi", 55, 2, [{ name: "label", type: "string", value: "Saltcrypt stair" }])
  writeFileSync(join(outDir, "rivervale.tmj"), `${JSON.stringify(map)}\n`)
}

function buildSaltcrypt(template) {
  const ground = Array.from({ length: COLS * ROWS }, () => GRASS)
  const decor = Array.from({ length: COLS * ROWS }, () => 0)
  const above = Array.from({ length: COLS * ROWS }, () => 0)
  const collision = Array.from({ length: COLS * ROWS }, () => 0)
  const reserved = new Set()
  const occupied = new Set()
  const water = new Set()
  const path = new Set()

  const keyOf = (x, y) => `${x},${y}`
  const mark = (x, y) => reserved.add(keyOf(x, y))

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const n = hash(Math.floor(x / 4), Math.floor(y / 4), 1)
      const speck = hash(x, y, 2)
      if (n < 0.4) ground[idx(x, y)] = speck > 0.35 ? GRASS : GRASS_ALT
      else if (n < 0.75) ground[idx(x, y)] = speck > 0.4 ? GRASS_VAR3 : GRASS
      else ground[idx(x, y)] = speck > 0.5 ? GRASS_ALT : GRASS_VAR3
      if (hash(x, y, 4) > 0.93) decor[idx(x, y)] = hash(x, y, 5) > 0.55 ? LEAVES : PEBBLES
      else if (hash(x, y, 6) > 0.97) decor[idx(x, y)] = hash(x, y, 7) > 0.5 ? FLOWER : TUFT
    }
  }

  const paint = (x, y, gid) => {
    if (!inBounds(x, y)) return
    ground[idx(x, y)] = gid
    decor[idx(x, y)] = 0
    above[idx(x, y)] = 0
    collision[idx(x, y)] = 0
    mark(x, y)
  }

  // South stair and processional path.
  for (let y = 46; y <= 53; y++) {
    for (const x of [47, 48, 49]) {
      paint(x, y, y >= 51 ? COBBLE : DIRT)
      path.add(keyOf(x, y))
    }
  }
  ground[idx(48, 52)] = STAIRS
  ground[idx(47, 52)] = COBBLE
  ground[idx(49, 52)] = COBBLE

  // Cobble court south of the drowned hall, with a worn processional strip.
  for (let y = 33; y <= 46; y++) {
    for (let x = 22; x <= 74; x++) {
      const edge = x === 22 || x === 74 || y === 33 || y === 46
      const aisle = x >= 47 && x <= 49
      paint(x, y, aisle ? COBBLE : edge || hash(x, y, 8) > 0.55 ? COBBLE : COBBLE_B)
      if (!aisle && hash(x, y, 18) > 0.88) decor[idx(x, y)] = hash(x, y, 19) > 0.5 ? PEBBLES : LEAVES
    }
  }

  // Garden wall around the court, open at the south stair and the hall door.
  for (let x = 21; x <= 75; x++) {
    if (x >= 46 && x <= 50) continue
    decor[idx(x, 47)] = GARDEN_WALL
    collision[idx(x, 47)] = COLLISION
    mark(x, 47)
  }
  for (let y = 33; y <= 47; y++) {
    decor[idx(21, y)] = GARDEN_WALL
    collision[idx(21, y)] = COLLISION
    mark(21, y)
    decor[idx(75, y)] = GARDEN_WALL
    collision[idx(75, y)] = COLLISION
    mark(75, y)
  }
  for (const x of [47, 48, 49]) {
    paint(x, 47, COBBLE)
    path.add(keyOf(x, 47))
  }

  // Ruined hall: remaining slate roof over the reliquary, collapsed nave below.
  for (let y = 10; y <= 32; y++) {
    for (let x = 32; x <= 64; x++) {
      paint(x, y, hash(x, y, 9) > 0.62 ? FLAGSTONE_DAMP : FLAGSTONE)
    }
  }
  for (let x = 32; x <= 64; x++) {
    above[idx(x, 10)] = x === 32 ? ROOF_TL : x === 64 ? ROOF_TR : ROOF_RIDGE
    above[idx(x, 17)] = x === 32 ? ROOF_L : x === 64 ? ROOF_R : ROOF_EAVE
    mark(x, 10)
    mark(x, 17)
  }
  for (let y = 11; y <= 16; y++) {
    for (let x = 32; x <= 64; x++) {
      const collapsed = x >= 45 && x <= 51 && y >= 13
      if (collapsed) continue
      above[idx(x, y)] = x === 32 ? ROOF_L : x === 64 ? ROOF_R : ROOF_MID
      mark(x, y)
    }
  }
  for (let x = 32; x <= 64; x++) {
    if (x >= 47 && x <= 49) {
      decor[idx(x, 31)] = x === 48 ? DOOR_TOP : WALL
      decor[idx(x, 32)] = x === 48 ? DOOR_BOT : WALL_BASE
      collision[idx(x, 31)] = 0
      collision[idx(x, 32)] = 0
      continue
    }
    decor[idx(x, 31)] = x === 32 ? WALL_L : x === 64 ? WALL_R : WALL
    decor[idx(x, 32)] = WALL_BASE
    collision[idx(x, 31)] = COLLISION
    collision[idx(x, 32)] = COLLISION
    mark(x, 31)
    mark(x, 32)
  }
  // Interior stone ribs, broken so the nave stays walkable.
  for (const y of [20, 26]) {
    for (const x of [36, 37, 59, 60]) {
      decor[idx(x, y)] = y === 20 ? INT_WALL_TOP : INT_WALL_BASE
      collision[idx(x, y)] = COLLISION
      mark(x, y)
    }
  }

  // Flooded salt pool in the collapsed nave.
  for (let y = 21; y <= 27; y++) {
    for (let x = 44; x <= 52; x++) {
      const dist = Math.hypot(x - 48, (y - 24) * 1.15)
      if (dist > 3.4) continue
      if (dist > 2.5) {
        ground[idx(x, y)] = COBBLE
        collision[idx(x, y)] = 0
        continue
      }
      water.add(keyOf(x, y))
      ground[idx(x, y)] = dist < 1.1 ? WATER : hash(x, y, 10) > 0.5 ? WATER_B : WATER_C
      decor[idx(x, y)] = 0
      above[idx(x, y)] = 0
      collision[idx(x, y)] = COLLISION
      mark(x, y)
    }
  }

  // Side cloister wings, cobble like the Rivervale courts.
  for (const [x0, x1] of [
    [24, 30],
    [66, 72],
  ]) {
    for (let y = 34; y <= 42; y++) {
      for (let x = x0; x <= x1; x++) paint(x, y, hash(x, y, 21) > 0.5 ? COBBLE : COBBLE_B)
    }
    for (let x = x0; x <= x1; x++) {
      decor[idx(x, 34)] = GARDEN_WALL
      collision[idx(x, 34)] = COLLISION
      mark(x, 34)
    }
    paint(Math.floor((x0 + x1) / 2), 34, COBBLE)
  }

  const place = (x, y, gid, block = false) => {
    if (!inBounds(x, y) || water.has(keyOf(x, y))) return
    decor[idx(x, y)] = gid
    above[idx(x, y)] = 0
    mark(x, y)
    collision[idx(x, y)] = block ? COLLISION : 0
  }
  place(46, 49, LAMP_TOP)
  place(46, 50, LANTERN)
  place(50, 49, LAMP_TOP)
  place(50, 50, LANTERN)
  place(44, 45, LANTERN)
  place(52, 45, LANTERN)
  place(34, 36, CRATE, true)
  place(28, 38, BARREL, true)
  place(68, 36, BARREL, true)
  place(70, 39, CRATE, true)
  place(26, 40, BARREL, true)
  place(72, 40, CRATE, true)
  place(30, 44, LANTERN)
  place(66, 44, LANTERN)
  place(38, 45, LANTERN)
  place(58, 45, LANTERN)
  place(40, 38, CRATE, true)
  place(56, 38, BARREL, true)
  place(40, 14, LANTERN)
  place(56, 14, LANTERN)
  place(48, 14, TREATY)
  place(48, 19, VAULT)
  place(42, 29, LANTERN)
  place(54, 29, LANTERN)
  place(48, 44, SIGN)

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
      if (reserved.has(keyOf(tx, ty)) || occupied.has(keyOf(tx, ty))) return false
      if (tx <= 0 || ty <= 0 || tx >= COLS - 1 || ty >= ROWS - 1) return false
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
    const nearRuin = x >= 19 && x <= 77 && y >= 8 && y <= 50
    const edge = x < 8 || y < 6 || x > COLS - 10 || y > ROWS - 6
    if (nearRuin) continue
    if (hash(x, y, 11) < (edge ? 0.08 : 0.28)) continue
    if (!canPlant(x, y)) continue
    plant(x, y, hash(x, y, 24) > 0.42 ? ORCHARD : PEAR)
  }
  for (let y = 2; y < ROWS - 2; y++) {
    for (let x = 2; x < COLS - 2; x++) {
      if (reserved.has(keyOf(x, y)) || occupied.has(keyOf(x, y))) continue
      if (decor[idx(x, y)] || above[idx(x, y)]) continue
      if (hash(x, y, 27) > 0.92) {
        decor[idx(x, y)] = hash(x, y, 28) > 0.5 ? BUSH : BUSH_B
        if (hash(x, y, 29) > 0.55) collision[idx(x, y)] = COLLISION
      }
    }
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1
      const southGate = y === ROWS - 1 && x >= 47 && x <= 49
      if (edge && !southGate) collision[idx(x, y)] = COLLISION
      if (southGate) {
        collision[idx(x, y)] = 0
        ground[idx(x, y)] = COBBLE
        decor[idx(x, y)] = 0
        above[idx(x, y)] = 0
      }
    }
  }

  const objects = []
  let nextId = 1
  const add = (name, type, tileX, tileY, properties) => {
    objects.push(objectAt(nextId, name, type, tileX, tileY, properties))
    nextId += 1
  }
  add("spawn-default", "spawn", 48, 50, [{ name: "spawnKey", type: "string", value: "default" }])
  add("spawn-from-rivervale", "spawn", 48, 48, [
    { name: "spawnKey", type: "string", value: "from:rivervale" },
  ])
  add("spawn-nave", "spawn", 48, 30, [{ name: "spawnKey", type: "string", value: "nave" }])
  add("spawn-reliquary", "spawn", 48, 18, [{ name: "spawnKey", type: "string", value: "reliquary" }])
  add("warp-saltcrypt-rivervale", "warp", 48, 52, [
    { name: "toRegionId", type: "string", value: "rivervale" },
    { name: "toSpawnKey", type: "string", value: "from:saltcrypt" },
    { name: "label", type: "string", value: "Stair back to Rivervale" },
  ])
  add("poi-saltcrypt-gate", "poi", 48, 44, [{ name: "label", type: "string", value: "Saltcrypt gate" }])
  add("poi-saltcrypt-nave", "poi", 48, 28, [{ name: "label", type: "string", value: "Drowned nave" }])
  add("poi-saltcrypt-reliquary", "poi", 48, 14, [{ name: "label", type: "string", value: "Salt reliquary" }])
  add("light-gate", "light", 46, 50, [{ name: "kind", type: "string", value: "lamp" }])
  add("light-nave", "light", 42, 29, [{ name: "kind", type: "string", value: "lamp" }])
  add("light-reliquary", "light", 40, 14, [{ name: "kind", type: "string", value: "lamp" }])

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
    tiledversion: template.tiledversion ?? "1.11.0",
    tileheight: TILE,
    tilesets: template.tilesets,
    tilewidth: TILE,
    type: "map",
    version: template.version ?? "1.10",
    width: COLS,
  }
}

const rivervale = JSON.parse(readFileSync(join(root, "public/world/maps/rivervale.tmj"), "utf8"))
writeHarbor()
writeWhisperwoodHarborGate()
writeRivervaleSaltcryptGate()
writeFileSync(join(outDir, "saltcrypt.tmj"), `${JSON.stringify(buildSaltcrypt(rivervale))}\n`)
console.log("wrote harbor_estuary, saltcrypt, and extra gates")
