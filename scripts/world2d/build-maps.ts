import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { buildAllRegionMaps } from "@/lib/world2d/map-generator"

const outDir = join(process.cwd(), "public/world/maps")

for (const { regionId, map } of buildAllRegionMaps()) {
  const path = join(outDir, `${regionId}.tmj`)
  writeFileSync(path, `${JSON.stringify(map)}\n`)
  console.log(`wrote ${path}`)
}

const imported = spawnSync(process.execPath, ["scripts/world2d/import-authored-maps.mjs"], {
  stdio: "inherit",
})
if (imported.status !== 0) process.exit(imported.status ?? 1)