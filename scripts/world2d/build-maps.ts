import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { buildAllRegionMaps } from "@/lib/world2d/map-generator"

const outDir = join(process.cwd(), "public/world/maps")

for (const { regionId, map } of buildAllRegionMaps()) {
  const path = join(outDir, `${regionId}.tmj`)
  writeFileSync(path, `${JSON.stringify(map)}\n`)
  console.log(`wrote ${path}`)
}