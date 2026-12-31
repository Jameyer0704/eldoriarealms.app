import { mkdirSync } from "node:fs"
import path from "node:path"
import type { Page, TestInfo } from "@playwright/test"
import { expect } from "@playwright/test"

export type MonitorState = {
  consoleErrors: string[]
  assetFailures: string[]
  fpsSamples: number[]
}

const ARTIFACT_ROOT =
  process.env.PLAYTEST_ARTIFACTS || path.join(process.cwd(), "test-results", "playtest-artifacts")

function isLocal(url: string) {
  try {
    const host = new URL(url).hostname
    return host === "localhost" || host === "127.0.0.1"
  } catch {
    return false
  }
}

function isAsset(url: string, resourceType: string) {
  if (["image", "font", "stylesheet", "media", "manifest"].includes(resourceType)) return true
  try {
    const pathname = new URL(url).pathname
    return (
      pathname.startsWith("/api/art/") ||
      pathname.startsWith("/models/") ||
      pathname.startsWith("/images/") ||
      /\.(webp|png|jpe?g|gif|svg|glb|gltf|ktx2|woff2?|css|js|map)$/i.test(pathname)
    )
  } catch {
    return false
  }
}

export function attachMonitor(page: Page): MonitorState {
  const state: MonitorState = { consoleErrors: [], assetFailures: [], fpsSamples: [] }

  page.on("console", (msg) => {
    if (msg.type() !== "error") return
    const text = msg.text()
    if (/Download the React DevTools|\[HMR\]|\[Fast Refresh\]/.test(text)) return
    state.consoleErrors.push(text)
  })
  page.on("pageerror", (error) => {
    state.consoleErrors.push(error.message)
  })
  page.on("response", (response) => {
    const url = response.url()
    if (!isLocal(url)) return
    if (response.status() < 400) return
    if (!isAsset(url, response.request().resourceType())) return
    state.assetFailures.push(`${response.status()} ${url}`)
  })

  return state
}

export async function sampleFps(page: Page, state: MonitorState) {
  const canvas = page.getByTestId("world-canvas")
  if ((await canvas.count()) === 0) return null
  const attr = await canvas.first().getAttribute("data-fps")
  const fromAttr = attr ? Number(attr) : NaN
  const sampled = Number.isFinite(fromAttr)
    ? fromAttr
    : await page.evaluate(() => {
        const value = (window as unknown as { __ELDORIA_WORLD_FPS?: number }).__ELDORIA_WORLD_FPS
        return typeof value === "number" ? value : null
      })
  if (typeof sampled === "number" && Number.isFinite(sampled)) {
    state.fpsSamples.push(sampled)
    return sampled
  }
  return null
}

export async function assertNoOverlap(page: Page) {
  const collisions = await page.evaluate(() => {
    const nodes = [
      ...document.querySelectorAll<HTMLElement>(
        'button, a, input, textarea, select, [role="button"], [role="link"], [role="tab"], [role="menuitem"]',
      ),
    ].filter((el) => {
      if (el.closest("[data-nextjs-dev-overlay], nextjs-portal")) return false
      const style = getComputedStyle(el)
      const box = el.getBoundingClientRect()
      if (style.visibility === "hidden" || style.display === "none" || style.pointerEvents === "none") {
        return false
      }
      if (box.width < 2 || box.height < 2) return false
      if (box.bottom < 0 || box.right < 0) return false
      if (box.top > window.innerHeight || box.left > window.innerWidth) return false
      return true
    })

    const hits: string[] = []
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i]
      const ar = a.getBoundingClientRect()
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j]
        if (a.contains(b) || b.contains(a)) continue
        const br = b.getBoundingClientRect()
        const overlap = !(
          ar.right <= br.left + 1 ||
          br.right <= ar.left + 1 ||
          ar.bottom <= br.top + 1 ||
          br.bottom <= ar.top + 1
        )
        if (!overlap) continue
        const contained =
          (ar.left <= br.left + 1 &&
            ar.right >= br.right - 1 &&
            ar.top <= br.top + 1 &&
            ar.bottom >= br.bottom - 1) ||
          (br.left <= ar.left + 1 &&
            br.right >= ar.right - 1 &&
            br.top <= ar.top + 1 &&
            br.bottom >= ar.bottom - 1)
        // A scene walk target sits under labeled hotspots. Full containment is
        // that hit layer, not two HUD controls fighting for the same click.
        if (contained) continue
        const name = (el: HTMLElement) =>
          el.getAttribute("data-testid") ||
          el.getAttribute("aria-label") ||
          el.textContent?.trim().slice(0, 40) ||
          el.tagName
        hits.push(`${name(a)} ∩ ${name(b)}`)
      }
    }
    return hits.slice(0, 24)
  })
  expect.soft(collisions, "interactive elements must not overlap").toEqual([])
}

export async function checkpoint(
  page: Page,
  testInfo: TestInfo,
  state: MonitorState,
  step: string,
) {
  const dir = path.join(
    ARTIFACT_ROOT,
    testInfo.project.name,
    testInfo.title.replace(/[^\w.-]+/g, "-").slice(0, 80),
  )
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${step}.png`)
  const dialogOpen = (await page.getByRole("dialog").count()) > 0
  const gotIt = page.getByRole("button", { name: "Got it" })
  if (!dialogOpen && (await gotIt.isVisible().catch(() => false))) {
    await gotIt.click({ timeout: 2000 }).catch(() => undefined)
  }
  await page.screenshot({ path: file, fullPage: false })
  await sampleFps(page, state)
  await assertNoOverlap(page)
  expect.soft(state.consoleErrors, `console errors at ${step}`).toEqual([])
  expect.soft(state.assetFailures, `4xx/5xx asset requests at ${step}`).toEqual([])
}

export function personaOf(testInfo: TestInfo): "guest" | "signed-in" {
  return testInfo.project.metadata?.persona === "signed-in" ? "signed-in" : "guest"
}

export function isPhone(testInfo: TestInfo) {
  return testInfo.project.metadata?.form === "phone"
}
