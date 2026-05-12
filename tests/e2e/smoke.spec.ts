import { expect, test } from "@playwright/test"

test("lobby renders the playable entry screen", async ({ page }) => {
  await page.goto("/")

  await expect(page.getByRole("heading", { name: "Eldoria: Living Realms" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Play Now" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Available Games" })).toBeVisible()
})

