import { chromium } from "@playwright/test"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const outDir = "/opt/cursor/artifacts"
await mkdir(outDir, { recursive: true })

const shots = [
  {
    name: "play-screen-before-390x844.png",
    url: "http://127.0.0.1:3010/dev/thread-preview?panel=explore",
    viewport: { width: 390, height: 844 },
  },
  {
    name: "play-screen-before-1280x800.png",
    url: "http://127.0.0.1:3010/dev/thread-preview?panel=explore",
    viewport: { width: 1280, height: 800 },
  },
  {
    name: "play-screen-after-390x844.png",
    url: "http://127.0.0.1:3000/dev/thread-preview?panel=explore",
    viewport: { width: 390, height: 844 },
  },
  {
    name: "play-screen-after-1280x800.png",
    url: "http://127.0.0.1:3000/dev/thread-preview?panel=explore",
    viewport: { width: 1280, height: 800 },
  },
]

const browser = await chromium.launch()
for (const shot of shots) {
  const context = await browser.newContext({ viewport: shot.viewport, locale: "en-US" })
  const page = await context.newPage()
  await page.goto(shot.url, { waitUntil: "domcontentloaded", timeout: 120_000 })
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {})
  await page.waitForTimeout(1500)
  const file = path.join(outDir, shot.name)
  await page.screenshot({ path: file, fullPage: false })
  console.log("wrote", file)
  await context.close()
}
await browser.close()