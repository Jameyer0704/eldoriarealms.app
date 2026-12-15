import { expect, test } from "@playwright/test"

test("Eldoria offers signup and a local turn with an explicit consequence", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Create your free account" })).toHaveAttribute(
    "href",
    "/signup",
  )
  await page.getByRole("link", { name: "Try a sample turn" }).click()
  await page.getByRole("button", { name: /Watch the door/ }).click()
  await expect(page.getByText(/hooded traveler/)).toBeVisible()
  await page.getByRole("link", { name: /Play This Adventure Free/ }).click()
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Sign up to play" }),
  ).toHaveAttribute("href", "/signup?next=%2F%3Fscenario%3Dbriarwood-mystery")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).not.toBeVisible()
  await expect(page.getByRole("link", { name: /Play This Adventure Free/ })).toBeFocused()
})

test("deep link opens Sunken Court while invalid realms stay in the lobby", async ({ page }) => {
  await page.goto("/?scenario=sunken-court")
  const sheet = page.getByRole("dialog")
  await expect(
    sheet.getByRole("heading", { name: "The Sunken Court", exact: true }).first(),
  ).toBeVisible()
  await expect(sheet.getByRole("link", { name: "Sign up for Tideglass" })).toHaveAttribute(
    "href",
    "/signup?next=%2F%3Fscenario%3Dsunken-court",
  )
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL(/\/$/)
  await page.goto("/?scenario=unknown")
  await expect(page.getByRole("button", { name: "Choose a tale" })).toBeVisible()
  await expect(sheet).not.toBeVisible()
})
