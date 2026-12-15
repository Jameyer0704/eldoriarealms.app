import { test, expect } from "./local"

test("a phone player can read a saved witness, switch tabs and draft a companion action", async ({
  page,
}) => {
  await page.goto("/dev/thread-preview")
  const open = page.getByRole("button", { name: /Open menu/ })
  await expect(open).toBeEnabled()
  await expect(open).toHaveAttribute("aria-haspopup", "dialog")
  await expect(page.getByRole("button", { name: "Open character" })).toHaveCount(0)
  await open.press("Enter")
  await expect(page.locator('button[aria-label^="Open menu"]')).toHaveAttribute("aria-expanded", "true")
  await expect(page.getByRole("dialog", { name: "Character & Tools" })).toHaveAccessibleDescription(
    /Story for your journal, Items for keepsakes, or Bonds for companions/,
  )
  const tabs = page.getByRole("tablist", { name: "Game menu" })
  await tabs.getByRole("tab", { name: "Bonds" }).press("Enter")
  await expect(page.getByText("Orren Vale · Oathkeepers")).toBeVisible()
  await expect(
    page.getByRole("progressbar", { name: "Affection with Seraphine" }).first(),
  ).toHaveAttribute("aria-valuenow", "40")
  await page.getByRole("tab", { name: "Journal", exact: true }).press("Enter")
  await expect(page.getByText(/owe the harbor/)).toBeVisible()
  await page.getByRole("button", { name: /Speak with Seraphine/ }).press("Enter")
  const field = page.getByRole("textbox", { name: "Player action" })
  await expect(field).toBeFocused()
  await expect(field).toHaveValue(/Seraphine/)
})

test("a stack can be inspected, used once, kept or dropped with confirmation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/dev/thread-preview?panel=bag")
  await page.getByRole("button", { name: /Expand item details/ }).press("Enter")
  await expect(page.getByText(/winter harvest/)).toBeVisible()
  await page.getByRole("button", { name: "Use", exact: true }).press("Enter")
  const drop = page.getByRole("button", { name: /Drop Moon Garden/ })
  await drop.press("Enter")
  await expect(page.getByRole("button", { name: "Keep item" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(drop).toBeFocused()
  await drop.press("Enter")
  await page.getByRole("button", { name: "Drop all 2" }).press("Enter")
  await expect(page.getByText("No items yet")).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("a party member can recover from clipboard denial without sharing anything", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  )
  await page.goto("/dev/thread-preview?panel=party")
  await expect(page.getByText(/1 ready · 2\/4 seats/)).toBeVisible()
  await expect(page.getByText("Creating a hero")).toBeVisible()
  await expect(page.getByRole("button", { name: "Start Game" })).toHaveCount(0)
  await page.getByRole("button", { name: "Copy link" }).press("Enter")
  await expect(page.getByRole("alert").filter({ hasText: /selected link/ })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "Invite friends" })).toBeFocused()
  await page.getByRole("button", { name: "Refresh party" }).press("Enter")
  await expect(page.getByRole("button", { name: "Refresh party" })).toBeEnabled()
})

test("the bag distinguishes a healing dose from a climbing aid on a narrow phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/dev/thread-preview?panel=potions")
  await expect(page.getByText(/climbing speed/)).toBeVisible()
  await expect(page.getByText(/4d4\+4/)).toBeVisible()
  const use = page.getByRole("button", { name: "Use", exact: true })
  await expect(use).toHaveCount(1)
  await use.press("Enter")
  await expect(use).toHaveCount(0)
  await expect(page.getByText("Potion of Climbing", { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
