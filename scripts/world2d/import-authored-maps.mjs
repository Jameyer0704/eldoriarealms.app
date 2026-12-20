#!/usr/bin/env node
/**
 * Ship Lyra's authored region maps on the engine layer contract.
 * Source: maps-v1.2 when present, otherwise maps-v1.1, then maps-v1.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = process.cwd()
const storeRoots = [
  "/cursor/stores/bot/eldoria/world-art/maps-v1.2",
  "/cursor/stores/bot/eldoria/world-art/maps-v1.1",
  "/cursor/stores/bot/eldoria/world-art/maps-v1",
]
const sourceDir = storeRoots.find((dir) => existsSync(join(dir, "rivervale.tmj")))
if (!sourceDir) {
  const shipped = join(root, "public/world/maps/rivervale.tmj")
  if (existsSync(shipped)) {
    const map = JSON.parse(readFileSync(shipped, "utf8"))
    const names = (map.tilesets ?? []).map((tileset) => tileset.name)
    if (names.includes("shore-v1.5-1") && map.layers?.some((layer) => layer.name === "above")) {
      console.log("authored store maps missing; keeping shipped v1.5 region maps")
      process.exit(0)
    }
  }
  console.error("authored maps missing from the store")
  process.exit(1)
}

const TILE = 64
const COLLISION = 288
const WATER = new Set(Array.from({ length: 20 }, (_, i) => 41 + i))

const HOTSPOT_ALIASES = {
  "hs-exit-cider-cellar-river": "hs-exit-cider-cellar",
}

const INTERIOR_DOORS = {
  "hs-exit-lantern-lark": { target_map: "lantern_lark", target_spawn: "entry", location_id: "loc-harbor-docks", target_location_id: "loc-lantern-lark" },
  "hs-exit-tarnished-flagon": { target_map: "tarnished_flagon", target_spawn: "entry", location_id: "loc-lantern-bridge", target_location_id: "loc-tarnished-flagon" },
}

const QUESTS = {
  harbor_estuary: {
    "ysra-venn": "q-harbor-ysra-crossing",
    "orren-vale": "q-harbor-orren-star",
    "corwin-tamsell": "q-harbor-concord-star-ledger",
  },
  rivervale: {
    "kael-thornmantle": "q-rv-bridge-ledger",
    "tomas-briar": "q-rv-tomas-wolf-moon",
  },
}

function prop(name, value) {
  const type = typeof value === "boolean" ? "bool" : typeof value === "number" ? "int" : "string"
  return { name, type, value }
}

function tileOf(object) {
  return {
    tileX: Math.floor(object.x / TILE),
    tileY: Math.floor((object.y - 1) / TILE),
  }
}

function contentIds(prefix) {
  const ids = new Set()
  const walk = (dir) => {
    for (const name of readdirSyncSafe(dir)) {
      const path = join(dir, name.name)
      if (name.isDirectory()) walk(path)
      else if (name.name.endsWith(".json")) {
        const text = readFileSync(path, "utf8")
        for (const match of text.matchAll(new RegExp(`"id":\\s*"(${prefix}[^"]+)"`, "g"))) ids.add(match[1])
      }
    }
  }
  walk(join(root, "content/eldoria/locations"))
  return ids
}

function readdirSyncSafe(dir) {
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []
}

const hotspotIds = contentIds("hs-")

function layer(map, name) {
  return map.layers.find((entry) => entry.name === name)
}

function convert(regionId) {
  const source = JSON.parse(readFileSync(join(sourceDir, `${regionId}.tmj`), "utf8"))
  const ground = layer(source, "ground")
  const decor = layer(source, "decor")
  const above = layer(source, "above-player") ?? layer(source, "above")
  const collision = layer(source, "collision")
  const objectsLayer = layer(source, "objects")
  if (!ground || !decor || !above || !collision || !objectsLayer) {
    throw new Error(`authored_layers_missing:${regionId}`)
  }

  const width = source.width
  const height = source.height
  const blocked = collision.data.slice()
  const tileType = new Map()
  for (const tileset of source.tilesets) {
    for (const tile of tileset.tiles ?? []) tileType.set(tileset.firstgid + tile.id, tile.type ?? "")
  }
  const buildingType = (type) =>
    type.startsWith("roof_") ||
    type.startsWith("wall_") ||
    type.startsWith("door_") ||
    type.startsWith("window_") ||
    type.startsWith("int_wall") ||
    type.endsWith("_part") ||
    type === "garden_wall" ||
    type === "tarnished_flagon" ||
    type === "rivervale_priory"
  const waterGround = (gid) => {
    if (WATER.has(gid)) return true
    const type = tileType.get(gid) ?? ""
    return type.startsWith("water_") || type.startsWith("shore_sand_") || type.startsWith("quay_water") || type.endsWith("_water")
  }
  for (let i = 0; i < ground.data.length; i++) {
    if (waterGround(ground.data[i])) blocked[i] = COLLISION
    const decorType = tileType.get(decor.data[i]) ?? ""
    const aboveType = tileType.get(above.data[i]) ?? ""
    if (buildingType(decorType) || buildingType(aboveType)) blocked[i] = COLLISION
  }

  const objects = []
  let nextId = 1
  const add = (kind, name, tileX, tileY, properties) => {
    objects.push({
      id: nextId++,
      name,
      type: kind,
      class: kind,
      x: tileX * TILE,
      y: (tileY + 1) * TILE,
      width: TILE,
      height: TILE,
      rotation: 0,
      visible: true,
      properties: [prop("tile_x", tileX), prop("tile_y", tileY), ...properties],
    })
    const index = tileY * width + tileX
    if (kind !== "light" && kind !== "ambient" && index >= 0 && index < blocked.length) blocked[index] = 0
  }

  const hub = regionId === "harbor_estuary" ? "loc-harbor-docks" : "loc-lantern-bridge"
  for (const object of objectsLayer.objects ?? []) {
    const { tileX, tileY } = tileOf(object)
    const props = Object.fromEntries((object.properties ?? []).map((entry) => [entry.name, entry.value]))
    const kind = object.type || object.class || ""
    if (kind === "spawn") {
      const raw = String(props.spawnKey ?? "default")
      const id =
        raw === "default"
          ? "default"
          : raw === "from:loc-harbor-docks"
            ? "from-harbor"
            : raw === "from:loc-rivervale"
              ? "from-rivervale"
              : raw.replaceAll(":", "-")
      add("spawn", id, tileX, tileY, [prop("id", id), prop("location_id", hub)])
      continue
    }
    if (kind === "warp") {
      const target = String(props.toRegionId ?? "")
      if (target === "harbor_estuary" || target === "rivervale") {
        const spawn = regionId === "rivervale" ? "from-rivervale" : "from-harbor"
        add("travel", object.name, tileX, tileY, [
          prop("target_map", target),
          prop("target_spawn", spawn),
          prop("label", String(props.label ?? object.name)),
          prop("location_id", hub),
        ])
      } else if (props.locationId && hotspotIds.has(object.name)) {
        add("hotspot", object.name, tileX, tileY, [
          prop("hotspot_id", object.name),
          prop("location_id", String(props.locationId)),
          prop("label", String(props.label ?? object.name)),
        ])
      } else {
        add("sign", object.name, tileX, tileY, [
          prop("text", String(props.label ?? "This road is closed.")),
          prop("location_id", hub),
        ])
      }
      continue
    }
    if (kind === "door") {
      const hotspotId = HOTSPOT_ALIASES[object.name] ?? object.name
      const interior = INTERIOR_DOORS[object.name]
      if (interior) {
        add("door", object.name, tileX, tileY, [
          prop("target_map", interior.target_map),
          prop("target_spawn", interior.target_spawn),
          prop("locked", false),
          prop("label", String(props.label ?? object.name)),
          prop("hotspot_id", hotspotId),
          prop("location_id", interior.location_id),
          prop("target_location_id", interior.target_location_id),
        ])
      } else if (hotspotIds.has(hotspotId)) {
        add("hotspot", object.name, tileX, tileY, [
          prop("hotspot_id", hotspotId),
          prop("location_id", String(props.locationId ?? hub)),
          prop("label", String(props.label ?? object.name)),
        ])
      }
      continue
    }
    if (kind === "hotspot") {
      const hotspotId = HOTSPOT_ALIASES[object.name] ?? object.name
      if (!hotspotIds.has(hotspotId)) continue
      add("hotspot", object.name, tileX, tileY, [
        prop("hotspot_id", hotspotId),
        prop("location_id", hub),
        prop("label", String(props.label ?? object.name)),
      ])
      continue
    }
    if (kind === "npc") {
      const npcId = String(props.npcId ?? object.name)
      const behavior = npcId === "corwin-tamsell" || npcId === "tomas-briar" ? "patrol" : "wander"
      add("npc", npcId, tileX, tileY, [
        prop("npc_id", npcId),
        prop("sprite", "npc-marker"),
        prop("behavior", behavior),
        prop("radius_tiles", behavior === "wander" ? 2 : 0),
        prop("path", behavior === "patrol" ? `${tileX},${tileY};${tileX + 2},${tileY}` : ""),
        prop("location_id", String(props.area ?? hub)),
      ])
      const hotspotId = `hs-npc-${npcId}`
      if (hotspotIds.has(hotspotId)) {
        add("hotspot", hotspotId, tileX, tileY, [
          prop("hotspot_id", hotspotId),
          prop("location_id", String(props.area ?? hub)),
          prop("label", npcId),
        ])
      }
      const questId = QUESTS[regionId]?.[npcId]
      if (questId) {
        add("quest_giver", `${npcId}-quest`, tileX, tileY, [
          prop("npc_id", npcId),
          prop("quest_id", questId),
          prop("location_id", String(props.area ?? hub)),
        ])
      }
    }
  }

  const doorName = regionId === "harbor_estuary" ? "hs-exit-lantern-lark" : "hs-exit-tarnished-flagon"
  const door = objects.find((object) => object.name === doorName)
  if (door) {
    const tileX = Number(door.properties.find((entry) => entry.name === "tile_x")?.value)
    const tileY = Number(door.properties.find((entry) => entry.name === "tile_y")?.value)
    const spawnId = regionId === "harbor_estuary" ? "from-lantern-lark" : "from-flagon"
    const stand = [{ x: tileX, y: tileY + 1 }, { x: tileX, y: tileY }, { x: tileX + 1, y: tileY }].find(
      (cell) => cell.x >= 0 && cell.y >= 0 && cell.x < width && cell.y < height && !blocked[cell.y * width + cell.x],
    ) ?? { x: tileX, y: tileY }
    add("spawn", spawnId, stand.x, stand.y, [prop("id", spawnId), prop("location_id", hub)])
  }

  add("ambient", regionId === "harbor_estuary" ? "harbor-water" : "river", regionId === "harbor_estuary" ? 48 : 40, regionId === "harbor_estuary" ? 40 : 28, [
    prop("sound", regionId === "harbor_estuary" ? "harbor-waves" : "river-current"),
    prop("radius_tiles", 8),
    prop("location_id", hub),
  ])

  const tilesets = source.tilesets.map((tileset) => {
    const copy = { ...tileset }
    delete copy.source
    if (typeof copy.image === "string" && !copy.image.startsWith("/")) {
      const pack = String(copy.name ?? "").startsWith("shore-v1.5-") ? "v1.5" : "v1.4"
      copy.image = `/world/tilesets/${pack}/rivervale-harbor/${copy.image}`
    }
    return copy
  })

  const out = {
    ...source,
    tilesets,
    layers: [
      { ...ground, name: "ground" },
      { ...decor, name: "decor" },
      { ...collision, name: "collision", visible: false, opacity: 0, data: blocked },
      { ...above, name: "above" },
      { ...objectsLayer, name: "objects", objects },
    ],
    nextobjectid: nextId,
  }
  const dest = join(root, "public/world/maps", `${regionId}.tmj`)
  writeFileSync(dest, `${JSON.stringify(out)}\n`)
  console.log(`wrote ${dest} from ${sourceDir}`)
}

convert("harbor_estuary")
convert("rivervale")
