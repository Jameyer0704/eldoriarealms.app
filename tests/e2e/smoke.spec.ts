import { expect, test } from "@playwright/test"

test("lobby renders the playable entry screen", async ({ page }) => {
  // Skip onboarding so the lobby renders immediately.
  await page.addInitScript(() => localStorage.setItem("eldoria_onboarding_complete", "true"))

  await page.goto("/")

  // The hero section shows the "Eldoria" heading.
  await expect(page.getByRole("heading", { name: /eldoria/i })).toBeVisible()

  // The "How to Play" button is always visible in the lobby header.
  await expect(page.getByRole("button", { name: /how to play/i })).toBeVisible()

  // The Solo tab is active by default and shows the "Start Adventure" CTA.
  await expect(page.getByRole("button", { name: /start adventure/i })).toBeVisible()
})
