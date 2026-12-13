#!/usr/bin/env node
/**
 * Pre-warm cached art via the app's /api/art route (generate once, persist in DB/blob).
 * Does NOT call OpenRouter directly — point at your dev/staging server only.
 *
 *   WARM_ART_BASE_URL=http://127.0.0.1:3000 pnpm art:warm
 *   pnpm art:warm --dry-run
 *
 * Never run against production unless explicitly intended.
 */
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const CAP = 330
const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const keysPath = join(root, "lib/art/manifest-keys.json")
const dryRun = process.argv.includes("--dry-run")
const base = (process.env.WARM_ART_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "")

if (/vercel\.app/i.test(base) && !process.env.WARM_ART_ALLOW_PROD) {
  console.error("Refusing prod-like URL without WARM_ART_ALLOW_PROD=1")
  process.exit(1)
}

let keys
try {
  keys = JSON.parse(readFileSync(keysPath, "utf8"))
} catch {
  console.error("Missing lib/art/manifest-keys.json — run: pnpm art:keys")
  process.exit(1)
}

if (keys.length > CAP) {
  console.error(`Key list ${keys.length} exceeds cap ${CAP}`)
  process.exit(1)
}

async function warm() {
  let ok = 0
  let fail = 0
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    if (dryRun) {
      console.log(`[dry-run] ${i + 1}/${keys.length} ${key}`)
      continue
    }
    try {
      const headers = {}
      const warmSecret = process.env.ART_WARM_SECRET?.trim()
      if (warmSecret) {
        headers["x-eldoria-art-warm"] = warmSecret
      }
      const res = await fetch(`${base}/api/art/${encodeURIComponent(key)}`, {
        signal: AbortSignal.timeout(180_000),
        headers,
      })
      const ct = res.headers.get("content-type") ?? ""
      if (res.ok && ct.startsWith("image/")) {
        ok++
        const kb = Math.round(Number(res.headers.get("content-length") || 0) / 1024)
        console.log(`OK ${i + 1}/${keys.length} ${key}${kb ? ` (~${kb}KB)` : ""}`)
      } else if (res.ok) {
        fail++
        console.warn(`FAIL not-image ${ct} ${key}`)
      } else {
        fail++
        console.warn(`FAIL ${res.status} ${key}`)
      }
    } catch (err) {
      fail++
      console.warn(`ERR ${key}`, err instanceof Error ? err.message : err)
    }
  }
  if (!dryRun) {
    console.log(`Done. ok=${ok} fail=${fail} (~$${(ok * 0.03).toFixed(2)} if all newly generated)`)
  }
}

warm().catch((e) => {
  console.error(e)
  process.exit(1)
})