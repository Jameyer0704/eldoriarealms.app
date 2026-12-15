import { test, expect } from "./local"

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
