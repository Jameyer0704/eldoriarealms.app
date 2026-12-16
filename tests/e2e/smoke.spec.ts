import { expect, test } from "@playwright/test"

const tideglassSignup = "/signup?next=%2F%3Fscenario%3Dsunken-court"

test("Eldoria offers one world and keeps alternate paths off the cover", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Eldoria", exact: true })).toBeVisible()
  const play = page.getByRole("link", { name: "Play Tideglass", exact: true })
  await expect(play).toHaveAttribute("href", tideglassSignup)
  const options = page.getByRole("button", { name: "More options", exact: true })
  await options.press("Enter")
  const sheet = page.getByRole("dialog", { name: "More options" })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText(/sample turn|daily chronicle/i)).toHaveCount(0)
  await expect(sheet.getByRole("heading", {name: "Rivervale"})).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(options).toBeFocused()
  await page.goto("/?scenario=briarwood-mystery")
  await expect(sheet.getByRole("link", { name: "Sign up to play" })).toHaveAttribute(
    "href",
    "/signup?next=%2F%3Fscenario%3Dbriarwood-mystery",
  )
  await page.keyboard.press("Escape")
  await expect(sheet).not.toBeVisible()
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
