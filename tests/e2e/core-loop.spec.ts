import { test, expect } from "./local"

test("a phone keeps the Tideglass destination through the age gate and login switch", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto("/")
  const play = page.getByRole("link", { name: "Play Tideglass", exact: true })
  await expect(play).toBeVisible()
  expect((await play.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await play.press("Enter")
  const dob = page.getByLabel("Date of birth", { exact: true })
  await expect(dob).toBeVisible()
  await expect(page.locator("#password")).toHaveCount(0)
  const next = "?next=%2F%3Fscenario%3Dsunken-court"
  const login = page.getByRole("link", { name: "Log in", exact: true })
  await expect(login).toHaveAttribute("href", "/login" + next)
  await login.press("Enter")
  await expect(page.getByLabel("Email or username", { exact: true })).toBeVisible()
  const signup = page.getByRole("link", { name: "Create an account", exact: true })
  await expect(signup).toHaveAttribute("href", "/signup" + next)
  await signup.press("Enter")
  await expect(dob).toBeVisible()
  await expect(dob).toHaveValue("")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("phone preset review preserves name and lets a player return to customization", async ({
  page,
}) => {
  await page.goto("/dev/hero-preview")
  await expect(page.getByRole("region", { name: "Cookie consent" })).toHaveCount(0)
  await page.getByRole("button", { name: /The Knight/ }).click()
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter")
  const name = page.getByRole("textbox", { name: "Hero name" })
  const quick = page.getByRole("button", { name: "Review preset and play" })
  await expect(quick).toBeDisabled()
  await name.fill("Mira Vale")
  await quick.press("Enter")
  await expect(page.getByRole("heading", { name: "Your hero" })).toBeFocused()
  await expect(page.getByText(/Mira Vale/).first()).toBeVisible()
  await expect(page.getByRole("heading", { name: "The Knight" })).toBeVisible()
  await page.getByRole("button", { name: "Edit kit and bonds" }).press("Enter")
  await page.getByRole("button", { name: "Women", exact: true }).press("Enter")
  await page.getByRole("button", { name: "Return to review" }).press("Enter")
  await expect(page.getByText(/Drawn to women/)).toBeVisible()
  await page.getByRole("button", { name: "Edit identity" }).press("Enter")
  await expect(name).toHaveValue("Mira Vale")
  await name.fill("Mira")
  await name.press("Enter")
  await expect(page.getByRole("heading", { name: "Your hero" })).toBeFocused()
  await expect(page.getByText(/Drawn to women/)).toBeVisible()
  await page.getByRole("button", { name: "Back" }).press("Enter")
  await expect(name).toHaveValue("Mira")
  await name.press("Enter")
  await expect(page.getByRole("heading", { name: "How you look" })).toBeFocused()
})

test("the six-step path also reaches review on a narrow phone", async ({ page }) => {
  await page.goto("/dev/hero-preview")
  await expect(page.getByRole("region", { name: "Cookie consent" })).toHaveCount(0)
  for (let step = 1; step <= 5; step++) {
    await expect(page.getByText(`Step ${step} of 6`)).toBeVisible()
    if (step === 2) await page.getByRole("textbox", { name: "Hero name" }).fill("Maris")
    await page.getByRole("button", { name: "Next", exact: true }).click()
  }
  await expect(page.getByRole("button", { name: "Begin", exact: true })).toBeVisible()
})
