import { test, expect } from "@playwright/test"

// Smoke test of the core solo loop against the deployed app:
// lobby → Start Adventure → CharacterCreator → Quick Start preset → game opens.
test("solo create → quick-start hero → opening narration renders", async ({ page }) => {
  // Skip the first-visit onboarding gate so we land directly on the lobby.
  await page.addInitScript(() => localStorage.setItem("eldoria_onboarding_complete", "true"))

  await page.goto("/")

  // Lobby (Solo tab is default): enter a name and start.
  await page.getByPlaceholder(/enter your name/i).fill("E2E Hero")
  await page.getByRole("button", { name: /start adventure/i }).click()

  // CharacterCreator "choose" screen — proves creation is no longer bypassed.
  await expect(page.getByText(/your hero awaits/i)).toBeVisible({ timeout: 25000 })
  await page.getByRole("button", { name: /quick start/i }).click()

  // Quick-start hero grid → pick a preset.
  await expect(page.getByText(/choose your hero/i)).toBeVisible({ timeout: 10000 })
  await page.getByText("Ser Roland").click()

  // Game board loads and an opening narration appears (AI opening or fallback).
  await expect(
    page.getByText(/Rivervale|Eldoria|tavern|adventure|begins|journey/i).first(),
  ).toBeVisible({ timeout: 60000 })
})
