import { chromium } from "@playwright/test"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const outDir = process.argv[2] || "/opt/cursor/artifacts"
const label = process.argv[3] || "before"
const url = "http://localhost:3000/dev/hero-preview"

const viewports = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1280x800", width: 1280, height: 800 },
]

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } })
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 })
  await page.waitForTimeout(800)
  const file = path.join(outDir, `character-creator-${label}-${vp.name}.png`)
  await page.screenshot({ path: file, fullPage: true })
  console.log(file)
}
await browser.close()