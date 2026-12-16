import { test, expect } from "./local"

for (const ferry of [true, false]) {
  test(`Tideglass · ${ferry ? "ferry" : "writ"} → relic → reopen → d20 → return to a changed quay`, async ({
    page,
  }) => {
    const play = async (name: RegExp) => page.getByRole("button", { name }).press("Enter")
    await page.goto("/dev/tideglass-preview")
    await expect(page.getByRole("heading", { name: "Harbor Docks" })).toBeFocused()
    await expect(page.getByRole("heading", { name: "Who gets the register?" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Read saved scenes" })).toHaveCount(0)
    await play(/^Journal$/)
    await play(/Moon Garden/)
    await expect(page.getByText(/pear trees flower/)).toBeVisible()
    await play(/^Story$/)
    await expect(page.getByRole("heading", { name: "Harbor Docks" })).toBeFocused()
    await play(ferry ? /Cast off/ : /Trust Orren/)
    await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
    await expect(page.getByText(ferry ? /All twelve crossed/ : /The ferry waits below/)).toBeVisible()
    await expect(page.getByText(ferry ? "+4 to align" : "+6 to align")).toBeVisible()
    await expect(page.getByRole("button", { name: /Offer the/ })).toBeInViewport()
    await expect(
      page.getByText(ferry ? "Wakeglass" : "Seal of the Ninth Bell", { exact: true }),
    ).toBeVisible()
    await page.getByRole("link", { name: "Save & exit" }).click()
    await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
    await page.goto("/dev/tideglass-preview")
    await play(/^Journal$/)
    const quay = page.getByRole("button", { name: /Harbor Docks/ })
    await quay.press("Space")
    await expect(quay).toHaveAttribute("aria-expanded", "true")
    await expect(
      page.getByText(ferry ? /Twelve lanterns crossed/ : /Twelve lanterns stayed/),
    ).toBeVisible()
    await expect(
      page.getByText(ferry ? /Twelve lanterns stayed/ : /Twelve lanterns crossed/),
    ).toHaveCount(0)
    await quay.press("Enter")
    await play(/^Story$/)
    const saved = page.getByRole("button", { name: "Journal", exact: true })
    const back = page.getByRole("button", { name: "Back to choices" })
    await saved.press("Space")
    await expect(page.getByRole("heading", { name: "Saved scenes" })).toBeFocused()
    const log = page.getByRole("region", { name: "Voyage through Llerivalen" })
    await expect(log).toContainText(ferry ? "register to Ysra" : "gave Orren the register")
    await expect(log).toContainText(
      ferry ? "trade your Wakeglass" : "trade your Seal of the Ninth Bell",
    )
    await expect(log).not.toContainText(ferry ? "gave Orren the register" : "register to Ysra")
    await page.keyboard.press("Tab")
    await expect(back).toBeFocused()
    await back.press("Enter")
    const align = page.getByRole("button", { name: /Align the tide lens/ })
    await expect(align).toBeFocused()
    await expect(align).toBeInViewport()
    const help = page.getByText("How does this roll work?")
    await help.press("Enter")
    await expect(page.getByText(/A d20 is a 20-sided die/)).toBeVisible()
    await expect(page.getByRole("button", { name: /Align the tide lens/ })).toContainText(
      ferry ? "Roll 9 or higher · 60% chance" : "Roll 7 or higher · 70% chance",
    )
    await play(/Align the tide lens/)
    await expect(page.getByText(ferry ? /8 \+ 4 = 12/ : /8 \+ 6 = 14/)).toBeVisible()
    await expect(help).toHaveCount(0)
    await expect(page.getByText(ferry ? /Miss · You rolled/ : /Success · You rolled/)).toBeVisible()
    await play(/Ask for a dance/)
    await expect(page.getByText(ferry ? /empty berths/ : /twelve are still waiting/)).toBeVisible()
    await page.reload()
    await expect(page.getByText(ferry ? /empty berths/ : /twelve are still waiting/)).toBeVisible()
    const beforeMara = await page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))
    const bell = page.getByText("A note beneath the quay bell")
    await bell.press("Enter")
    await play(/Ask Mara about the ferry/)
    await expect(
      page.getByText(
        ferry ? /Mara counted twelve empty berths/ : /Mara remembers twelve passengers/,
      ),
    ).toBeVisible()
    await play(/Ask Mara about the register/)
    await expect(page.getByText(ferry ? /ferry cleat/ : /red sealing wax/)).toBeVisible()
    await bell.press("Space")
    expect(await page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))).toBe(
      beforeMara,
    )
    await expect(page.getByRole("button", { name: /Sign the joint/ })).toHaveCount(ferry ? 0 : 1)
    await play(/^Journal$/)
    await expect(page.getByText(/Courting/)).toBeVisible()
    await play(/^Story$/)
    await play(ferry ? /Post the minister/ : /Sign the joint/)
    await expect(page.getByText(/Seraphine DuMont/)).toBeVisible()
    await expect(page.getByRole("button", { name: /Enter the Sunken Court/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    expect(
      await page.locator("main").evaluate((node) => node.getAnimations({ subtree: true }).length),
    ).toBe(0)
  })
}

test("a narrow phone reopens a version 1 trade at the garden without spending another choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 580 })
  const old = JSON.stringify({ version: 1, moves: ["writ", "trade"] })
  await page.addInitScript((save) => {
    if (location.pathname === "/dev/tideglass-preview")
      sessionStorage.setItem("dev-tideglass-fixture", save)
  }, old)
  await page.goto("/dev/tideglass-preview")
  await expect(page.getByRole("heading", { name: "Moon Garden" })).toBeVisible()
  const saved = page.getByRole("button", { name: "Journal", exact: true })
  await expect(saved).toBeVisible()
  expect((await saved.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await saved.click()
  const log = page.getByRole("region", { name: "Voyage through Llerivalen" })
  await expect(log).toContainText("Meet Orren Vale under the pear trees")
  await expect(log).toContainText("The lens took your Seal of the Ninth Bell")
  await expect(log).not.toContainText("You rolled")
  const summary = log.locator("summary").first()
  expect((await summary.boundingBox())?.height).toBeGreaterThanOrEqual(48)
  await summary.press("Space")
  await expect(summary).toBeFocused()
  await expect(log.locator("ol")).toBeHidden()
  await summary.press("Enter")
  await expect(log.locator("ol")).toBeVisible()
  const back = page.getByRole("button", { name: "Back to choices" })
  expect((await back.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await back.click()
  const first = page
    .getByRole("group", { name: "Choose your next move" })
    .getByRole("button")
    .first()
  await expect(first).toBeFocused()
  await expect(first).toBeInViewport()
  expect(await page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))).toBe(old)
})

test("court journal drafts the saved outcome without sending or replacing existing text", async ({
  page,
}) => {
  await page.goto("/dev/thread-preview")
  const journal = page.getByRole("button", { name: "Tideglass journal" })
  const input = page.getByRole("textbox", { name: "Player action" })
  await journal.press("Enter")
  await page.getByRole("button", { name: /safe passage/ }).press("Enter")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue(/each winter to sing with Orren Vale/)
  await input.fill("An unfinished thought")
  await journal.press("Enter")
  await expect(page.getByRole("button", { name: /safe passage/ })).toBeDisabled()
  await page.keyboard.press("Escape")
  await expect(input).toHaveValue("An unfinished thought")
})

test("fixture board shows a playable narration and keyboard save exit", async ({ page }) => {
  await page.goto("/dev/thread-preview")
  await expect(page.getByText(/stair lights one lamp/).first()).toBeVisible()
  await expect(page.getByText(/stair lights one lamp/).first()).toBeInViewport()
  await expect(page.getByRole("textbox", { name: "Player action" })).toBeInViewport()
  await page.getByRole("button", { name: "Approach & kit" }).click()
  await page.getByRole("button", { name: "Tender", exact: true }).click()
  await expect(page.getByRole("textbox", { name: "Player action" })).toBeFocused()
  await page.getByRole("button", { name: "Dice", exact: true }).click()
  const dice = page.getByRole("dialog", { name: "Dice Roller" })
  await expect(dice).toBeVisible()
  await expect(dice).toHaveAccessibleDescription(/choose a die to roll/)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Save and exit to lobby" }).press("Enter")
  await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
})

test("reading controls move focus without spending a choice or losing the map", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 580 })
  await page.goto("/dev/tideglass-preview")
  const button = (name: RegExp) => page.getByRole("button", { name })
  await expect(button(/^Show map$/)).toHaveCount(0)
  await expect(button(/^Journal$/)).toHaveAttribute("aria-expanded", "false")
  await expect(button(/Moon Garden/)).toHaveCount(0)
  await button(/^Journal$/).press("Enter")
  await expect(button(/^Story$/)).toHaveAttribute("aria-expanded", "true")
  await expect(button(/Moon Garden/)).toBeVisible()
  await button(/^Story$/).press("Enter")
  await expect(button(/Moon Garden/)).toHaveCount(0)
  await button(/^Choices$/).press("Enter")
  await expect(button(/Cast off/)).toBeFocused()
  await expect(button(/Cast off/)).toBeInViewport()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
  await expect(button(/^Show map$/)).toHaveCount(0)
  const lens = page.getByRole("img", { name: /blue Wakeglass shines/ })
  await expect(lens).toBeVisible()
  await button(/^Journal$/).press("Enter")
  await expect(lens).toHaveCount(0)
  await expect(button(/Moon Garden/)).toBeVisible()
  await expect(page.getByText("Wakeglass · Kept", { exact: true })).toBeVisible()
  await button(/^Story$/).press("Enter")
  await expect(lens).toBeVisible()
})

test("rotating the phone keeps both the selected relic and the same decision", async ({ page }) => {
  await page.goto("/dev/tideglass-preview")
  const button = (name: RegExp) => page.getByRole("button", { name })
  await button(/Trust Orren/).press("Enter")
  const lens = page.getByRole("img", { name: /amber Seal of the Ninth Bell/ })
  await expect(lens).toBeVisible()
  const before = await page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))
  await page.setViewportSize({ width: 1024, height: 680 })
  await expect(lens).toHaveCount(0)
  await expect(button(/^Fold map$/)).toBeVisible()
  await expect(page.getByText(/You gave Orren the register/)).toBeVisible()
  await button(/^Fold map$/).press("Enter")
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(lens).toBeVisible()
  await button(/^Journal$/).press("Space")
  await expect(button(/Harbor Docks/)).toBeVisible()
  await button(/^Back to choices$/).press("Enter")
  await expect(button(/Align the tide lens/)).toBeFocused()
  await expect(button(/Offer the Seal/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(await page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))).toBe(before)
})

test("a sealed letter opens on the phone and offers a reply without sending it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const sends: string[] = []
  await page.route("**/api/dm/stream", (route) => {
    sends.push(route.request().method())
    return route.abort()
  })
  await page.goto("/dev/thread-preview")
  const journal = page.getByRole("button", { name: "Tideglass journal" })
  const field = page.getByRole("textbox", { name: "Player action" })
  await journal.press("Enter")
  await page.getByText("Letter from Orren Vale").press("Enter")
  await expect(page.getByText(/changed the date on our oath/)).toBeVisible()
  await page.getByRole("button", { name: /Draft a reply/ }).press("Enter")
  await expect(field).toBeFocused()
  await expect(field).toHaveValue(/original tide tables/)
  await journal.press("Enter")
  await page.getByText("Letter from Orren Vale").press("Enter")
  await expect(page.getByRole("button", { name: /Ask for time/ })).toBeDisabled()
  await page.keyboard.press("Escape")
  await expect(field).toHaveValue(/original tide tables/)
  expect(sends).toEqual([])
})
