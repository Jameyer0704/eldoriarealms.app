import { test, expect } from "./local"

test.beforeEach(async ({ page, baseURL }) => {
  // These fixtures need only the local app and its art, never a live game.
  const origin = new URL(baseURL!).origin
  await page.route("**/*", (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin || request.method() !== "GET" || url.pathname.startsWith("/api/")) {
      return route.fulfill({ status: 204 })
    }
    return route.fallback()
  })
})

for (const width of [390, 1024]) {
  test(`Explore at ${width}px fetches one matching set of layers through hydration`, async ({ page }) => {
    const images: string[] = []
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname
      if (path.includes("/locations/layers/") || path.includes("/explore/sprites/")) images.push(path)
    })
    await page.setViewportSize({ width, height: 844 })
    await page.goto("/dev/explore")
    const layers = page.locator("[data-layer] img")
    await expect(layers).toHaveCount(3)
    await layers.evaluateAll((nodes) => Promise.all(nodes.map((node) => (node as HTMLImageElement).decode())))
    await page.getByRole("tab", { name: "Read" }).click()
    await expect(page.getByRole("tab", { name: "Read" })).toHaveAttribute("aria-selected", "true")
    await page.getByRole("tab", { name: "Explore" }).click()
    await expect(page.getByTestId("explore-avatar")).toBeInViewport()
    const suffix = width < 768 ? "-mobile.webp" : ".webp"
    expect(images.filter((url) => url.includes("/layers/")).sort()).toEqual(
      ["fg", "mid", "sky"].map((slot) => `/images/eldoria/cartoon/locations/layers/location-harbor-docks-dusk-${slot}${suffix}`),
    )
    expect(images.some((url) => url.endsWith("-sheet.webp"))).toBe(false)
  })
}

for (const width of [390, 1024]) {
  test(`at ${width}px only the active region loads until the atlas opens`, async ({ page }) => {
    const art: string[] = []
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname
      if (/\/images\/(regions\/|eldoria-regional-plates|eldoria-painted-atlas)/.test(path)) art.push(path)
    })
    await page.setViewportSize({ width, height: 844 })
    await page.goto("/dev/thread-preview?panel=region")
    const painting = page.locator('[data-painted-region="frosthold"] img')
    await expect(painting).toHaveAttribute("loading", "lazy")
    await painting.evaluate((node: HTMLImageElement) => node.decode())
    expect(art).toEqual(["/images/regions/frosthold.webp"])
    await page.getByRole("button", { name: "All regions" }).click()
    const atlas = page.locator('img[src$="/images/eldoria-painted-atlas.webp"]')
    await expect(atlas).toBeVisible()
    await atlas.evaluate((node: HTMLImageElement) => node.decode())
    const url = width < 768 ? "/images/regions/atlas-mobile.webp" : "/images/eldoria-painted-atlas.webp"
    expect(art).toEqual(["/images/regions/frosthold.webp", url])
  })
}

test("a missing tile falls back to the region landscape", async ({ page }) => {
  await page.route("**/images/regions/frosthold.webp", (route) => route.fulfill({ status: 404 }))
  await page.goto("/dev/thread-preview?panel=region")
  const fallback = page.getByRole("navigation", { name: "Nearby destinations" }).locator("img")
  await expect(fallback).toHaveAttribute("src", /hero-desktop-16x9/)
  await fallback.evaluate((node: HTMLImageElement) => node.decode())
})

test("reading and typing in Harbor do not load hidden maps or move the avatar", async ({ page }) => {
  const maps: string[] = []
  page.on("request", (request) => {
    if (/\/images\/(regions\/|eldoria-regional-plates|eldoria-painted-atlas)/.test(request.url())) {
      maps.push(request.url())
    }
  })
  await page.goto("/dev/thread-preview?panel=explore")
  await expect(page.getByTestId("explore-avatar")).toBeInViewport()
  const composer = page.getByRole("textbox", { name: "Player action" })
  await expect(composer).toBeEditable()
  await composer.click()
  await expect(composer).toBeFocused()
  const height = () => composer.evaluate((field) => field.getBoundingClientRect().height)
  const oneLine = await height()
  await composer.fill("Across the water\nI see a sail\nand a light.")
  await expect.poll(height).toBeGreaterThan(oneLine)
  await composer.fill("")
  await expect.poll(height).toBe(oneLine)
  const avatar = page.getByTestId("explore-avatar")
  await expect(avatar).toBeInViewport()
  const position = () => avatar.evaluate((node) => node.getBoundingClientRect().x)
  const left = await position()
  await composer.pressSequentially("wasd")
  await expect(composer).toHaveValue("wasd")
  expect(await position()).toBeCloseTo(left)
  await page.getByRole("button", { name: "Read story" }).click()
  await expect(avatar).not.toBeVisible()
  await page.getByRole("button", { name: "Back to map" }).click()
  await expect(avatar).toBeInViewport()
  await expect(composer).toHaveValue("wasd")
  expect(maps).toEqual([])
})

test("the camera covers both edges through a walk and a phone rotation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto("/dev/explore")
  const avatar = page.getByTestId("explore-avatar")
  const plane = page.getByRole("button", { name: "Walk in scene" })
  const edges = () => plane.evaluate((node) => {
    const { left, right } = node.getBoundingClientRect()
    const band = node.closest("[data-read]")!.getBoundingClientRect()
    return { left: Math.round(left - band.left), right: Math.round(right - band.right) }
  })

  await page.getByRole("tab", { name: "Read" }).click()
  await page.getByRole("tab", { name: "Explore" }).click()
  await expect(avatar).toBeInViewport()
  const start = await edges()
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowRight")
  await expect.poll(async () => (await edges()).left).toBeLessThan(start.left)
  expect((await edges()).right).toBeGreaterThanOrEqual(0)
  await expect(avatar).toBeInViewport()
  await page.setViewportSize({ width: 780, height: 320 })
  await expect.poll(edges).toEqual({ left: 0, right: 0 })
  await expect(avatar).toBeInViewport()
})

test("opening the guide and menu for the first time preserves a draft on a narrow phone", async ({ page }) => {
  await page.goto("/dev/thread-preview?panel=region")
  const composer = page.getByRole("textbox", { name: "Player action" })
  await composer.fill("Watch the river.")
  await page.getByRole("button", { name: "Guide", exact: true }).click()
  const guide = page.getByRole("dialog", { name: "How to play" })
  await expect(guide).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(guide).toBeHidden()
  await page.getByRole("button", { name: /Open menu/ }).click()
  const drawer = page.getByRole("dialog", { name: "Character & Tools" })
  await expect(drawer).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(composer).toHaveValue("Watch the river.")
})

test("a living scene leaves room for the story before and after opening the travel guide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/dev/thread-preview")
  const scene = page.getByRole("region", { name: "Living scene" })
  const log = page.locator("#adventure-log")
  await expect(page.getByRole("textbox", { name: "Player action" })).toBeEditable()
  await expect(scene).toBeInViewport()
  await expect(log).toBeInViewport()
  await expect(scene.locator("img")).toHaveAttribute("src", /portrait-seraphine-dumont-neutral.webp/)
  await scene.getByRole("button", { name: "Map", exact: true }).click()
  const map = page.getByRole("dialog", { name: "Eldoria travel map" })
  await expect(map.getByRole("region", { name: "Travel with your hero" })).toBeVisible()
  await map.getByRole("button", { name: "Back to story" }).click()
  await expect(map).toBeHidden()
  await page.setViewportSize({ width: 1024, height: 844 })
  await expect(log).toBeInViewport()
  await expect(page.getByRole("textbox", { name: "Player action" })).toBeInViewport()
})
