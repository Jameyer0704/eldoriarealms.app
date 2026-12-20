import type { Locator, Page } from "@playwright/test"
import { expect, test } from "./local"

test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 2 })

const board = "/dev/thread-preview?panel=explore"
// IntersectionObserver can round a fully visible element to 0.999999 on a retina viewport.
const fullyVisible = { ratio: 0.999 }

async function withCutout(page: Page) {
  // WebKit still exercises the same layout, but only Chromium can override the system insets.
  if (page.context().browser()?.browserType().name() !== "chromium") {
    return { top: 0, right: 0, bottom: 0, left: 0 }
  }
  const insets = { top: 32, right: 14, bottom: 26, left: 12 }
  const session = await page.context().newCDPSession(page)
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets })
  return insets
}

// Check inner scrollports too. The body already clips horizontal overflow.
async function expectPhoneLayout(root: Locator) {
  const overflow = await root.evaluate((el) => {
    const viewports = [...el.querySelectorAll("*")].filter((node) => {
      if (node.scrollWidth <= node.clientWidth + 1) return false
      return ["auto", "scroll"].includes(getComputedStyle(node).overflowX)
    })
    return [document.documentElement, el, ...viewports]
      .filter((node) => node.scrollWidth > node.clientWidth + 1)
      .map((node) => [node.tagName, node.clientWidth, node.scrollWidth])
  })
  expect(overflow).toEqual([])
  const controls = root.locator(
    "button:visible, summary:visible, textarea:visible, input:visible, a:visible",
  )
  const misses = await controls.evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const { width, height, left, right } = node.getBoundingClientRect()
      if (width >= 44 && height >= 44 && left >= -1 && right <= innerWidth + 1) return []
      return [[node.getAttribute("aria-label") ?? node.textContent, width, height, left, right]]
    }),
  )
  expect(misses).toEqual([])
}

test("at 360px the satchel, text view, action menu and shop are reachable by touch", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto("/dev/explore")
  const stage = page.getByRole("region", { name: /harbor docks/i })
  const bag = stage.getByRole("button", { name: /Satchel/ })
  await bag.tap()
  await expect(stage.getByRole("region", { name: "Satchel" })).toBeInViewport()
  await bag.tap()
  await expect(bag).toHaveAttribute("aria-expanded", "false")
  await stage.getByRole("tab", { name: "Read" }).tap()
  await expect(stage.getByRole("button", { name: "Walk in scene" })).toBeHidden()
  await expectPhoneLayout(stage)
  await stage.getByRole("button", { name: /Rope-seller/ }).tap()
  const menu = stage.getByRole("menu", { name: /Rope-seller/ })
  await expect(menu).toBeInViewport(fullyVisible)
  await expectPhoneLayout(menu)
  await menu.getByRole("menuitem", { name: "Buy" }).tap()
  const shop = stage.getByRole("dialog")
  await expectPhoneLayout(shop)
  await shop.getByRole("tab", { name: "Sell" }).tap()
  await expect(shop.getByText("Nothing to sell")).toBeInViewport()
  await shop.getByRole("button", { name: "Close shop" }).tap()
  await expect(shop).toBeHidden()
})

test("a slow scene reserves its space and a failed layer cannot trap the player", async ({
  page,
}) => {
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/layers/*-mid*.webp", async (route) => {
    await pending
    await route.abort()
  })
  await page.goto("/dev/explore", { waitUntil: "domcontentloaded" })
  const loading = page.getByRole("status", { name: /Loading scene/ })
  const stage = page.getByRole("region", { name: /harbor docks/i })
  await expect(loading).toBeInViewport()
  const before = await stage.boundingBox()
  release()
  await expect(loading).toBeHidden()
  expect(await stage.boundingBox()).toEqual(before)
  await stage.getByRole("tab", { name: "Read" }).tap()
  await expect(stage.getByRole("button", { name: /Tide register/ })).toBeVisible()
})

test("the portrait crop fetches mobile art and keeps scene markers independently tappable", async ({
  page,
}) => {
  const requests: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/locations/layers/")) requests.push(request.url())
  })
  await page.goto("/dev/explore")
  const stage = page.getByRole("region", { name: /harbor docks/i })
  const avatar = page.getByTestId("explore-avatar")
  const markers = stage.locator('button[aria-haspopup="menu"]')
  await expect(markers.first()).toBeInViewport({ ...fullyVisible, timeout: 15_000 })
  await expect(stage.getByRole("status", { name: "Loading scene" })).toHaveCount(0)
  expect(requests.length).toBeGreaterThan(0)
  expect(requests.filter((url) => !url.endsWith("-mobile.webp"))).toEqual([])
  await expectPhoneLayout(stage)
  const targets = await markers.evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return {
        x,
        y,
        hit: button.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
      }
    }),
  )
  expect(targets.length).toBeGreaterThan(1)
  for (const [i, target] of targets.entries()) {
    expect(target.hit).toBe(true)
    for (const other of targets.slice(i + 1)) {
      expect(
        Math.max(Math.abs(target.x - other.x), Math.abs(target.y - other.y)),
      ).toBeGreaterThanOrEqual(44)
    }
  }
  const start = await avatar.boundingBox()
  const plane = stage.getByRole("button", { name: "Walk in scene" })
  const { width, height } = (await plane.boundingBox())!
  await plane.tap({ position: { x: width - 8, y: height * 0.7 } })
  await expect(avatar).toBeInViewport(fullyVisible)
  expect((await avatar.boundingBox())!.x).toBeGreaterThan(start!.x)
})

test("the compact preview shows prose and the action tray leaves the draft reachable", async ({
  page,
}) => {
  await withCutout(page)
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto(board)
  const log = page.locator("#adventure-log")
  const paragraph = log.getByText(/The stair lights/)
  await expect(paragraph).toBeVisible()
  const box = (await log.boundingBox())!
  const top = (await paragraph.boundingBox())!.y
  const leading = await paragraph.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight))
  expect(top + 2 * leading).toBeLessThanOrEqual(box.y + box.height)
  await page.setViewportSize({ width: 360, height: 480 })
  await page.getByRole("button", { name: /PG-13 · Options/ }).tap()
  await expect(page.getByRole("textbox", { name: "Player action" })).toBeInViewport(fullyVisible)
  await expectPhoneLayout(page.getByTestId("board-play-layout"))
})

test("the Harbor board keeps the player and draft when expanding the reader", async ({ page }) => {
  const insets = await withCutout(page)
  await page.goto(board)
  const shell = page.getByTestId("board-play-layout")
  const header = page.getByRole("button", { name: /Open menu/ })
  await expect(header).toBeEnabled({ timeout: 15_000 })
  expect((await header.boundingBox())!.y).toBeGreaterThanOrEqual(insets.top)
  const avatar = page.getByTestId("explore-avatar")
  await expect(avatar).toBeInViewport(fullyVisible)
  await expect(page.getByRole("button", { name: "Jump to latest" })).toBeHidden()
  await expectPhoneLayout(shell)
  const spawn = await avatar.boundingBox()
  await page.getByRole("button", { name: "Movement pad" }).tap()
  await page.getByRole("button", { name: "Walk right" }).tap()
  expect((await avatar.boundingBox())!.x).toBeGreaterThan(spawn!.x)
  await page.getByRole("button", { name: "Movement pad" }).tap()
  const input = page.getByRole("textbox", { name: "Player action" })
  const draft = "I walk west past the docks."
  await input.pressSequentially(draft)
  await expect(input).toHaveValue(draft)
  const position = await avatar.boundingBox()
  await page.getByRole("button", { name: "Read story" }).tap()
  await expect(avatar).toBeHidden()
  const log = page.locator("#adventure-log")
  await expect(log.getByText(/The stair lights/)).toBeInViewport()
  await log.locator("summary").filter({ hasText: "Reading options" }).tap()
  await page.getByRole("button", { name: /PG-13 · Options/ }).tap()
  await expect(input).toBeInViewport(fullyVisible)
  await expectPhoneLayout(shell)
  await page.getByRole("button", { name: "Hide options" }).tap()
  await page.getByRole("button", { name: "Back to map" }).tap()
  await expect(avatar).toBeInViewport(fullyVisible)
  expect(await avatar.boundingBox()).toEqual(position)
  await expect(input).toHaveValue(draft)
  await page.setViewportSize({ width: 360, height: 480 })
  await expectPhoneLayout(shell)
  const send = await page.getByRole("button", { name: "Send action" }).boundingBox()
  expect(send!.y + send!.height).toBeLessThanOrEqual(480 - insets.bottom)
})

test("scene markers respond to taps after rotation, with motion only when requested", async ({
  page,
}) => {
  await withCutout(page)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(board)
  const stage = page.getByRole("region", { name: /harbor docks/i })
  const log = page.locator("#adventure-log")
  await expect(stage).toBeVisible()
  await stage.getByRole("button", { name: /Lantern & Lark/ }).tap()
  const menu = stage.getByRole("menu")
  await expect(menu).toBeInViewport(fullyVisible)
  await page.setViewportSize({ width: 740, height: 360 })
  await expect(menu).toBeInViewport(fullyVisible)
  await expect(menu.getByRole("menuitem", { name: "Go through" })).toBeInViewport(fullyVisible)
  await expect(menu.getByRole("menuitem", { name: "Inspect" })).toBeInViewport(fullyVisible)
  await expectPhoneLayout(stage)
  await menu.getByRole("menuitem", { name: "Inspect" }).tap({ trial: true })
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  const pad = stage.getByRole("button", { name: "Movement pad" })
  await expect(pad).toBeInViewport(fullyVisible)
  await pad.tap()
  await expect(stage.getByRole("group", { name: "Walk" })).toBeInViewport(fullyVisible)
  await page.getByRole("button", { name: "Read story" }).tap()
  await expect(log).not.toHaveCSS("animation-name", "none")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(log).toHaveCSS("animation-name", "none")
})

test("the travel sheet has a single close control and selectable map markers", async ({ page }) => {
  const insets = await withCutout(page)
  await page.goto(board)
  await page.getByRole("button", { name: /PG-13 · Options/ }).tap()
  await page.getByRole("button", { name: "Travel log & places" }).tap()
  const sheet = page.getByRole("dialog", { name: "World Map" })
  const close = sheet.getByRole("button", { name: /^Close( panel)?$/ })
  await expect(close).toHaveCount(1)
  const map = sheet.getByRole("group", { name: "Region map" })
  const market = map.getByRole("button", { name: "Salt Market" })
  await expect(market).toBeInViewport(fullyVisible)
  await market.tap()
  await expect(market).toHaveAttribute("aria-pressed", "true")
  await expect(sheet.getByText("Salt Market", { exact: true })).toBeInViewport()
  await expect(sheet.getByRole("button", { name: /Travel ·/ })).toBeEnabled()
  await sheet.locator("summary").filter({ hasText: "Landmarks & discovered places" }).tap()
  await expectPhoneLayout(sheet)
  const button = (await close.boundingBox())!
  expect(button.x + button.width).toBeLessThanOrEqual(360 - insets.right)
  await close.tap()
  await expect(sheet).toBeHidden()
})

test("reading comfort settings are reachable and apply to the open passage", async ({ page }) => {
  const insets = await withCutout(page)
  const warnings: string[] = []
  page.on("console", (message) => {
    if (message.text().includes("Cannot update a component")) warnings.push(message.text())
  })
  await page.goto(board)
  await page.getByRole("button", { name: "Read story" }).tap()
  await page.getByRole("button", { name: "Game settings" }).tap()
  const settings = page.getByRole("dialog", { name: "Game Settings" })
  const largest = settings.getByRole("button", { name: "Largest narration text" })
  await largest.tap()
  await settings.getByRole("button", { name: "Relaxed" }).tap()
  await expect(largest).toHaveAttribute("aria-pressed", "true")
  await expectPhoneLayout(settings)
  const close = settings.getByRole("button", { name: "Close", exact: true })
  await expect(close).toBeInViewport(fullyVisible)
  expect((await close.boundingBox())!.y).toBeGreaterThanOrEqual(insets.top)
  const right = (await largest.boundingBox())!
  expect(right.x + right.width).toBeLessThanOrEqual(360 - insets.right)
  await close.tap()
  const paragraph = page.locator("#adventure-log").getByText(/The stair lights/)
  await expect(paragraph).toHaveCSS("font-size", "21px")
  const leading = await paragraph.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight))
  expect(leading).toBeCloseTo(21 * 1.9)
  expect(warnings).toEqual([])
})

test("large, relaxed narration and long actions fit while a reply is pending", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "eldoria_reader",
      JSON.stringify({ fontSize: "xl", lineComfort: "relaxed" }),
    ),
  )
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/api/dm/stream", async (route) => {
    await pending
    await route.fulfill({
      contentType: "text/event-stream",
      body: 'data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n',
    })
  })
  await page.goto(board)
  await page.getByRole("button", { name: "Read story" }).tap()
  const log = page.locator("#adventure-log")
  const prose = log.getByText(/The stair lights/)
  await expect(prose).toHaveCSS("font-size", "21px")
  const leading = await prose.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight))
  expect(leading).toBeCloseTo(21 * 1.9)
  const draft = "West".repeat(60)
  await page.getByRole("textbox", { name: "Player action" }).fill(draft)
  await page.getByRole("button", { name: "Send action" }).tap()
  const skeleton = log.getByRole("status").locator('[data-slot="skeleton"]').first()
  await expect(skeleton).toBeVisible()
  await expect(skeleton).toHaveCSS("animation-name", "none")
  await expectPhoneLayout(log)
  release()
  await expect(skeleton).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Retry action" })).toBeVisible()
})

test("Storybook stays inside the safe area with large type and an open chapter list", async ({
  page,
}) => {
  const insets = await withCutout(page)
  await page.goto("/dev/thread-preview")
  await page.getByRole("button", { name: /Open menu/ }).tap()
  const drawer = page.getByRole("dialog", { name: "Character & Tools" })
  await expect(drawer).toHaveCSS("animation-name", "none")
  await expect(drawer).toHaveCSS("transition-property", "none")
  const tabs = page.getByRole("tablist", { name: "Game menu" })
  await expect(tabs).toBeInViewport(fullyVisible)
  await expectPhoneLayout(drawer)
  const tabBox = (await tabs.boundingBox())!
  expect(tabBox.x).toBeGreaterThanOrEqual(insets.left)
  expect(tabBox.x + tabBox.width).toBeLessThanOrEqual(360 - insets.right)
  await page.getByRole("button", { name: "Read as Book" }).tap()
  const book = page.getByRole("dialog", { name: "Storybook" })
  await expect(book).toHaveCSS("animation-name", "none")
  await book.getByRole("button", { name: "Large" }).tap()
  await book.getByRole("button", { name: "Chapters" }).tap()
  await expectPhoneLayout(book)
  await book.getByRole("button", { name: "Chapter 1" }).tap()
  await expect(book.getByText(/The stair lights/)).toBeInViewport()
  const close = book.getByRole("button", { name: "Close", exact: true }).last()
  await expect(close).toBeInViewport(fullyVisible)
  const box = (await close.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(insets.top)
  expect(box.x + box.width).toBeLessThanOrEqual(360 - insets.right)
  await close.tap()
  await expect(book).toBeHidden()
})
