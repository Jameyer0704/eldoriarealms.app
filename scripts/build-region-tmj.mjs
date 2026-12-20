#!/usr/bin/env node
/**
 * Build 96×54 region .tmj maps (64px cells) from region JSON + explore walk grids.
 * Tiled gids: terrain firstgid 1 (grass=1, stone_cobble=4, sand=5, quay_plank_h=7).
 */
import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const MAP_W = 96
const MAP_H = 54
const CHUNK_W = 32
const CHUNK_H = 18

const G = {
  grass: 1,
  cobble: 4,
  sand: 5,
  quay: 7,
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"))
}

function loadSceneMap() {
  const { loadAuthoredLocations } = awaitImport(
    "../lib/content/authored/loader.ts",
  )
  const { loadAllExploreScenes } = awaitImport("../lib/game/explore/load-scenes.ts")
  const locations = loadAuthoredLocations()
  return loadAllExploreScenes({ locations }).byLocationId
}

async function awaitImport(rel) {
  return import(path.join(ROOT, rel))
}

function fillLayer(w, h, value) {
  return Array(w * h).fill(value)
}

function stampWalkable(data, w, walkable, ox, oy) {
  for (let row = 0; row < walkable.length; row++) {
    const line = walkable[row] ?? ""
    for (let col = 0; col < line.length; col++) {
      const tx = ox + col
      const ty = oy + row
      if (tx >= w || ty >= MAP_H) continue
      data[ty * w + tx] = line[col] === "." ? G.cobble : G.sand
    }
  }
}

function buildRegionTmj(regionId) {
  const region = readJson(path.join(ROOT, `public/world/regions/${regionId}.json`))
  const ground = fillLayer(MAP_W, MAP_H, G.sand)
  const sceneMap = null // filled by caller via sync loader below

  return { region, ground }
}

function main() {
  const regions = ["harbor_estuary", "rivervale"]
  const exploreDir = path.join(ROOT, "content/eldoria/explore")
  const harborBatch = JSON.parse(fs.readFileSync(path.join(exploreDir, "batch-01-harbor.json"), "utf8"))
  const harborDocks = harborBatch.find((s) => s.locationId === "loc-harbor-docks")

  const rivervaleBatch = JSON.parse(
    fs.readFileSync(path.join(ROOT, "content/eldoria/locations/batch-02-rivervale.json"), "utf8"),
  )
  const lanternBridge = rivervaleBatch.find((l) => l.id === "loc-lantern-bridge")?.explore

  const scenes = {
    "loc-harbor-docks": harborDocks,
    "loc-lantern-bridge": lanternBridge,
  }

  for (const regionId of regions) {
    const region = readJson(path.join(ROOT, `public/world/regions/${regionId}.json`))
    const ground = fillLayer(MAP_W, MAP_H, G.sand)
    for (const chunk of region.chunks) {
      const scene = scenes[chunk.locationId]
      if (scene?.walkable) {
        stampWalkable(ground, MAP_W, scene.walkable, chunk.chunkX * CHUNK_W, chunk.chunkY * CHUNK_H)
      }
    }

    const tmj = {
      compressionlevel: -1,
      height: MAP_H,
      width: MAP_W,
      infinite: false,
      orientation: "orthogonal",
      renderorder: "right-down",
      tiledversion: "1.11.0",
      tileheight: 64,
      tilewidth: 64,
      type: "map",
      version: "1.10",
      layers: [
        {
          id: 1,
          name: "ground",
          type: "tilelayer",
          visible: true,
          opacity: 1,
          x: 0,
          y: 0,
          width: MAP_W,
          height: MAP_H,
          data: ground,
        },
        {
          id: 2,
          name: "water_and_edges",
          type: "tilelayer",
          visible: true,
          opacity: 1,
          x: 0,
          y: 0,
          width: MAP_W,
          height: MAP_H,
          data: fillLayer(MAP_W, MAP_H, 0),
        },
        {
          id: 3,
          name: "buildings",
          type: "tilelayer",
          visible: true,
          opacity: 1,
          x: 0,
          y: 0,
          width: MAP_W,
          height: MAP_H,
          data: fillLayer(MAP_W, MAP_H, 0),
        },
        {
          id: 4,
          name: "decals",
          type: "tilelayer",
          visible: true,
          opacity: 1,
          x: 0,
          y: 0,
          width: MAP_W,
          height: MAP_H,
          data: fillLayer(MAP_W, MAP_H, 0),
        },
      ],
      nextlayerid: 5,
      nextobjectid: 1,
      tilesets: [
        { firstgid: 1, source: "../tilesets/v1.1/rivervale-harbor/terrain.tsj" },
        { firstgid: 41, source: "../tilesets/v1.1/rivervale-harbor/water.tsj" },
        { firstgid: 61, source: "../tilesets/v1.1/rivervale-harbor/buildings.tsj" },
        { firstgid: 101, source: "../tilesets/v1.1/rivervale-harbor/props.tsj" },
        { firstgid: 133, source: "../tilesets/v1.1/rivervale-harbor/interiors.tsj" },
        { firstgid: 145, source: "../tilesets/v1.1/rivervale-harbor/decals.tsj" },
      ],
    }

    const out = path.join(ROOT, `public/world/maps/${regionId}.tmj`)
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, JSON.stringify(tmj, null, 2))
    console.log("wrote", out)
  }

  const packRel = "../tilesets/v1.1/rivervale-harbor"
  const sampleSrc = path.join(ROOT, "public/world/tilesets/v1.1/rivervale-harbor/harbor-street-sample.tmj")
  const sampleDst = path.join(ROOT, "public/world/maps/harbor-street-sample.tmj")
  if (fs.existsSync(sampleSrc)) {
    let raw = fs.readFileSync(sampleSrc, "utf8")
    for (const name of ["terrain", "water", "buildings", "props", "interiors", "decals"]) {
      raw = raw.replaceAll(`"source": "${name}.tsj"`, `"source": "${packRel}/${name}.tsj"`)
    }
    fs.writeFileSync(sampleDst, raw)
    console.log("wrote", sampleDst)
  }
}

main()