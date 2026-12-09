// Re-encodes existing generated_art rows that hold base64 data URLs into
// WebP (max 1024px, quality 80) in place. No image regeneration.
// Usage: DATABASE_URL=... node scripts/compress-art.mjs [--dry-run]

import { neon } from "@neondatabase/serverless"
import sharp from "sharp"

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) {
  console.error("DATABASE_URL (or POSTGRES_URL) is required")
  process.exit(1)
}
const dryRun = process.argv.includes("--dry-run")
const sql = neon(url)

const size = async () =>
  (await sql`select pg_size_pretty(pg_total_relation_size('generated_art')) as pretty,
                   pg_total_relation_size('generated_art') as bytes`)[0]

const before = await size()
console.log(`generated_art size before: ${before.pretty} (${before.bytes} bytes)`)

const keys = await sql`select asset_key from generated_art where url like 'data:image/%' order by asset_key`
console.log(`data-URL rows: ${keys.length}${dryRun ? " (dry run)" : ""}`)

let changed = 0
let savedBytes = 0
for (const { asset_key } of keys) {
  const [{ url: stored }] = await sql`select url from generated_art where asset_key = ${asset_key}`
  const m = /^data:(image\/[a-z+]+);base64,(.+)$/is.exec(stored)
  if (!m) continue
  const src = Buffer.from(m[2], "base64")
  let out
  try {
    out = await sharp(src)
      .rotate()
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toBuffer()
  } catch (err) {
    console.warn(`skip ${asset_key}: ${String(err).slice(0, 120)}`)
    continue
  }
  const next = `data:image/webp;base64,${out.toString("base64")}`
  if (next.length >= stored.length) {
    console.log(`keep ${asset_key}: webp not smaller (${stored.length} -> ${next.length})`)
    continue
  }
  if (!dryRun) {
    await sql`update generated_art set url = ${next} where asset_key = ${asset_key} and url = ${stored}`
  }
  changed++
  savedBytes += stored.length - next.length
  console.log(`${dryRun ? "would compress" : "compressed"} ${asset_key}: ${stored.length} -> ${next.length} chars`)
}

if (!dryRun) await sql`vacuum analyze generated_art`.catch((e) => console.warn(`vacuum skipped: ${String(e.message).slice(0, 100)}`))
const after = await size()
console.log(`rows compressed: ${changed}, chars saved: ${savedBytes}`)
console.log(`generated_art size after: ${after.pretty} (${after.bytes} bytes)`)
