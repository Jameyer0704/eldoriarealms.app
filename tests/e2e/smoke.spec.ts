import { expect, test } from "@playwright/test"

const tideglassSignup = "/signup?next=%2F%3Fscenario%3Dsunken-court"

test("Eldoria offers signup and a local turn with an explicit consequence", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
  const play = page.getByRole("link", { name: "Play Tideglass", exact: true })
  await expect(play).toHaveAttribute("href", tideglassSignup)
  const options = page.getByRole("button", { name: "More options", exact: true })
  await options.press("Enter")
  const sheet = page.getByRole("dialog", { name: "More options" })
  await expect(sheet).toBeVisible()
  await sheet.locator("summary").filter({ hasText: "Try a sample turn" }).press("Enter")
  const sample = sheet.getByRole("region", { name: "Sample turn" })
  await sample.getByRole("button", { name: /Watch the door/ }).press("Enter")
  await expect(sample.getByText(/hooded traveler/)).toBeVisible()
  await sample.getByRole("link", { name: "Play This Adventure Free" }).press("Enter")
  await expect(sheet.getByRole("link", { name: "Sign up to play" })).toHaveAttribute(
    "href",
    "/signup?next=%2F%3Fscenario%3Dbriarwood-mystery",
  )
  await page.keyboard.press("Escape")
  await expect(sheet).not.toBeVisible()
  await expect(options).toBeFocused()
  await expect(play).toHaveAttribute("href", tideglassSignup)
})

test("deep link opens Sunken Court while invalid realms stay in the lobby", async ({ page }) => {
  await page.goto("/?scenario=sunken-court")
  const sheet = page.getByRole("dialog")
  await expect(
    sheet.getByRole("heading", { name: "The Sunken Court", exact: true }).first(),
  ).toBeVisible()
  await expect(sheet.getByRole("link", { name: "Sign up for Tideglass" })).toHaveAttribute(
    "href",
    tideglassSignup,
  )
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL(/\/$/)
  await page.goto("/?scenario=unknown")
  await expect(page.getByRole("button", { name: "More options" })).toBeVisible()
  await expect(sheet).not.toBeVisible()
})
