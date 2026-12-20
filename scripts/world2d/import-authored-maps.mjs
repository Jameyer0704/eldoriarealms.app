#!/usr/bin/env node
/**
 * Ship Lyra's maps-v1.2 region maps.
 * Collision and objects stay verbatim. The only layer change is renaming
 * above-player to above.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = process.cwd()
const storeRoots = ["/cursor/stores/bot/eldoria/world-art/maps-v1.2"]
const sourceDir = storeRoots.find((dir) => existsSync(join(dir, "rivervale.tmj")))
if (!sourceDir) {
  const shipped = join(root, "public/world/maps/rivervale.tmj")
  if (existsSync(shipped)) {
    const map = JSON.parse(readFileSync(shipped, "utf8"))
    const names = (map.tilesets ?? []).map((tileset) => tileset.name)
    if (names.includes("shore-v1.5-1") && map.layers?.some((layer) => layer.name === "above")) {
      console.log("authored store maps missing; keeping shipped v1.2 region maps")
      process.exit(0)
    }
  }
  console.error("authored maps missing from the store")
  process.exit(1)
}

function convert(regionId) {
  const source = JSON.parse(readFileSync(join(sourceDir, `${regionId}.tmj`), "utf8"))
  const layers = source.layers.map((layer) =>
    layer.name === "above-player" ? { ...layer, name: "above" } : layer,
  )
  if (!layers.some((layer) => layer.name === "above")) {
    throw new Error(`authored_above_missing:${regionId}`)
  }
  const dest = join(root, "public/world/maps", `${regionId}.tmj`)
  writeFileSync(dest, `${JSON.stringify({ ...source, layers })}\n`)
  console.log(`wrote ${dest} from ${sourceDir}`)
}

convert("harbor_estuary")
convert("rivervale")
