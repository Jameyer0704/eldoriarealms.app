#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "../..")
const result = spawnSync(
  "npx",
  ["--yes", "tsx", join(root, "scripts/world2d/build-maps.ts")],
  { cwd: root, stdio: "inherit", env: process.env },
)

process.exit(result.status ?? 1)