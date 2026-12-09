#!/usr/bin/env node
/**
 * Writes lib/art/manifest-keys.json from the TypeScript manifest (run after manifest edits).
 * Does not call OpenRouter.
 */
import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const require = createRequire(import.meta.url)

// Vitest/tsconfig path alias won't work here; use dynamic import via built test runner fallback:
const keysPath = join(root, "lib/art/manifest-keys.json")

async function main() {
  const { register } = await import("node:module")
  const { pathToFileURL } = await import("node:url")
  // Node 22+ can import .ts with type stripping when experimental
  const manifestUrl = pathToFileURL(join(root, "lib/art/manifest.ts")).href
  let keys
  try {
    const mod = await import(manifestUrl)
    keys = mod.ART_MANIFEST_KEYS
  } catch {
    console.error("Could not import lib/art/manifest.ts. Run: pnpm test tests/art/manifest.test.ts and use vitest to dump keys, or use Node 22+.")
    process.exit(1)
  }
  writeFileSync(keysPath, JSON.stringify(keys, null, 2) + "\n")
  console.log(`Wrote ${keys.length} keys to lib/art/manifest-keys.json`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})