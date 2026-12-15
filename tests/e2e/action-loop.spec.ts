import { test, expect } from "./local"

for (const ferry of [true, false]) {
  test(`Tideglass · ${ferry ? "ferry" : "writ"} → relic → reopen → d20 → return to a changed quay`, async ({
    page,
  }) => {
    const play = async (name: RegExp) => page.getByRole("button", { name }).press("Enter")
    await page.goto("/dev/tideglass-preview")
    await play(/Moon Garden/)
    await expect(page.getByText(/pear trees flower/)).toBeVisible()
    await play(ferry ? /Cast off/ : /Trust Orren/)
    await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
    await expect(
      page.getByText(ferry ? "Wakeglass" : "Seal of the Ninth Bell", { exact: true }),
    ).toBeVisible()
    await page.getByRole("link", { name: "Save & exit" }).click()
    await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
    await page.goto("/dev/tideglass-preview")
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
  await button(/^Fold map$/).press("Enter")
  await expect(button(/Moon Garden/)).toHaveCount(0)
  await button(/^Choices$/).press("Enter")
  await expect(button(/Cast off/)).toBeFocused()
  await expect(button(/Cast off/)).toBeInViewport()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
  await expect(button(/^Show map$/)).toBeVisible()
  await button(/^Show map$/).press("Enter")
  await expect(button(/Moon Garden/)).toBeVisible()
  await expect(page.getByText("Wakeglass", { exact: true })).toBeVisible()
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
