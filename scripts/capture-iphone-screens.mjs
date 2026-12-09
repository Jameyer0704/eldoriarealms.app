import { chromium, devices } from "@playwright/test"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const outDir = process.argv[2] || "/opt/cursor/artifacts"
const shots = [
  { name: "before-landing-iphone-390.png", url: "https://v0-dungeons-and-dragons-game-silk.vercel.app/", device: "iPhone 12" },
  { name: "after-landing-iphone-390.png", url: "http://127.0.0.1:3000/", device: "iPhone 12" },
  { name: "after-landing-iphone-430.png", url: "http://127.0.0.1:3000/", device: "iPhone 14 Pro Max" },
  { name: "after-game-iphone-390.png", url: "http://127.0.0.1:3000/dev/story-ui", device: "iPhone 12" },
]

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
for (const shot of shots) {
  const profile = devices[shot.device]
  const context = await browser.newContext({
    ...profile,
    locale: "en-US",
  })
  const page = await context.newPage()
  await page.goto(shot.url, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {})
  await page.evaluate(() => {
    try {
      localStorage.setItem("eldoria_onboarding_complete", "true")
      localStorage.setItem("eldoria_content_warning_dismissed", "true")
    } catch {
      /* ignore */
    }
  })
  await page.waitForTimeout(800)
  const file = path.join(outDir, shot.name)
  await page.screenshot({ path: file, fullPage: true })
  console.log("wrote", file)
  await context.close()
}
await browser.close()