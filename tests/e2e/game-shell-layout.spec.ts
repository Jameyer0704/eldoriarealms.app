import { expect, test, type Locator, type Page } from "@playwright/test"

type Box = { name: string; x: number; y: number; width: number; height: number }

async function dismissCookies(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "eldoria_cookie_prefs",
      JSON.stringify({ v: 1, analytics: false }),
    )
  })
}

async function boxOf(locator: Locator, name: string): Promise<Box> {
  const box = await locator.boundingBox()
  expect(box, `${name} should be visible`).toBeTruthy()
  return { name, ...box! }
}

function overlaps(a: Box, b: Box, tolerance = 1): boolean {
  return !(
    a.x + a.width <= b.x + tolerance ||
    b.x + b.width <= a.x + tolerance ||
    a.y + a.height <= b.y + tolerance ||
    b.y + b.height <= a.y + tolerance
  )
}

async function expectNoOverlap(page: Page, names: string[]) {
  const boxes: Box[] = []
  for (const name of names) {
    const locator = page.locator(`[data-shell-region="${name}"]`)
    if ((await locator.count()) === 0) continue
    if (!(await locator.first().isVisible())) continue
    boxes.push(await boxOf(locator.first(), name))
  }

  const collisions: string[] = []
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      if (overlaps(boxes[i], boxes[j])) {
        collisions.push(`${boxes[i].name} ∩ ${boxes[j].name}`)
      }
    }
  }
  expect(collisions, "shell regions must not overlap").toEqual([])
}

async function expectUncovered(page: Page, selector: string, label: string) {
  const locator = page.locator(selector)
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  expect(box, `${label} box`).toBeTruthy()
  const hit = await page.evaluate(
    ({ x, y }) => {
      const node = document.elementFromPoint(x, y)
      return node instanceof Element
        ? node.closest("[data-shell-stat], [data-shell-region]")?.getAttribute("data-shell-stat") ??
            node.closest("[data-shell-region]")?.getAttribute("data-shell-region") ??
            node.tagName
        : null
    },
    { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
  )
  expect(hit, `${label} must remain uncovered`).toBe(label)
}

test.describe("game shell layout", () => {
  test.beforeEach(async ({ page }) => {
    await dismissCookies(page)
  })

  test("phone 390x844 keeps chrome regions from overlapping", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const session = await page.context().newCDPSession(page)
    await session.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true,
    })
    await page.goto("/dev/shell")
    await expect(page.getByTestId("game-shell")).toBeVisible()

    await expectNoOverlap(page, ["header", "stage", "story", "composer", "nav"])
    await expectUncovered(page, "[data-shell-stat='hp']", "hp")
    await expectUncovered(page, "[data-shell-stat='gold']", "gold")

    const stage = await boxOf(page.locator("[data-shell-region='stage']"), "stage")
    expect(stage.height).toBeGreaterThan(844 * 0.22)
    expect(stage.height).toBeLessThan(844 * 0.4)

    const header = await boxOf(page.locator("[data-shell-region='header']"), "header")
    expect(header.height).toBeLessThan(72)

    await page.getByRole("button", { name: "Help" }).click()
    const help = page.locator("[data-shell-overlay='help']")
    await expect(help).toBeVisible()
    const helpBox = await boxOf(help, "help")
    expect(helpBox.y).toBeGreaterThanOrEqual(header.y + header.height - 1)
    await expectUncovered(page, "[data-shell-stat='hp']", "hp")
    await page.getByRole("button", { name: "Help" }).click()

    await page.getByRole("button", { name: "Ask Nerissa why she waited" }).click()
    const dialogue = page.locator("[data-shell-overlay='dialogue']")
    await expect(dialogue).toBeVisible()
    const dialogueBox = await boxOf(dialogue, "dialogue")
    expect(dialogueBox.width).toBeGreaterThan(300)
    expect(dialogueBox.height).toBeGreaterThan(700)
    const centerHit = await page.evaluate(() => {
      const node = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
      return node instanceof Element
        ? Boolean(node.closest("[data-shell-overlay='dialogue']"))
        : false
    })
    expect(centerHit).toBe(true)
  })

  test("desktop 1280x800 uses a 55/45 split without overlapping regions", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/dev/shell")
    await expect(page.getByTestId("game-shell")).toBeVisible()

    await expectNoOverlap(page, ["header", "stage", "story", "composer"])
    await expect(page.locator("[data-shell-region='nav']")).toBeHidden()

    const stage = await boxOf(page.locator("[data-shell-region='stage']"), "stage")
    const story = await boxOf(page.locator("[data-shell-region='story']"), "story")
    const composer = await boxOf(page.locator("[data-shell-region='composer']"), "composer")
    expect(stage.x).toBeLessThan(story.x)
    expect(Math.abs(stage.width / 1280 - 0.55)).toBeLessThan(0.04)
    expect(story.x).toBeGreaterThanOrEqual(stage.x + stage.width - 1)
    expect(composer.y).toBeGreaterThanOrEqual(story.y + story.height - 1)

    await page.getByRole("button", { name: "Open drawers" }).click()
    const drawer = page.locator("[data-shell-overlay='drawer']")
    await expect(drawer).toBeVisible()
    const drawerBox = await boxOf(drawer, "drawer")
    expect(drawerBox.x).toBeGreaterThan(1280 * 0.4)
    expect(drawerBox.height).toBeGreaterThan(700)
  })

  test("phone keyboard inset keeps the composer visible without overlap", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/dev/shell")
    await page.getByLabel("What do you do?").click()
    await page.evaluate(() => {
      const viewport = window.visualViewport
      if (!viewport) throw new Error("visualViewport missing")
      Object.defineProperty(viewport, "height", { configurable: true, get: () => 500 })
      Object.defineProperty(viewport, "offsetTop", { configurable: true, get: () => 0 })
      viewport.dispatchEvent(new Event("resize"))
    })
    await expect(page.getByTestId("game-shell")).toHaveAttribute("data-keyboard", "open")
    await expect(page.locator("[data-shell-region='composer']")).toBeVisible()
    await expect(page.locator("[data-shell-region='story']")).toBeVisible()
    await expectNoOverlap(page, ["header", "story", "composer"])
    const composer = await boxOf(page.locator("[data-shell-region='composer']"), "composer")
    expect(composer.y + composer.height).toBeLessThanOrEqual(501)
  })

  test("phone landscape keeps stage and story side by side without overlap", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await page.goto("/dev/shell")
    await expectNoOverlap(page, ["header", "stage", "story", "composer", "nav"])
    const stage = await boxOf(page.locator("[data-shell-region='stage']"), "stage")
    const story = await boxOf(page.locator("[data-shell-region='story']"), "story")
    expect(stage.x + stage.width).toBeLessThanOrEqual(story.x + 1)
  })
})
