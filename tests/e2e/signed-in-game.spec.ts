import { randomUUID } from "node:crypto"
import type { Page } from "@playwright/test"
import { expect, test } from "./local"

// Opt in only on a loopback Next server with a disposable, migrated Postgres DB.
// No mail or model provider is required to reach the Harbor.
test.skip(process.env.ELDORIA_E2E_DB !== "1", "Needs the local database fixture")

async function startAdventure(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/signup", { waitUntil: "networkidle" })
  await page.getByLabel("Date of birth", { exact: true }).fill("1990-05-17")
  await page.getByRole("button", { name: "Continue", exact: true }).click()
  await page.locator("#name").fill("Mira")
  await page.locator("#email").fill(`hero-${randomUUID()}@example.test`)
  await page.locator("#password").fill(randomUUID())
  await page.locator("#legal-terms").check()
  await page.getByRole("button", { name: "Create account", exact: true }).click()
  await expect(page.locator('[data-eldoria-lobby="signed-in"]')).toBeVisible()
  // The server renders Play before the new document has hydrated.
  await expect(page.getByRole("note", { name: "Content advisory" })).toBeVisible()
  await page.getByRole("button", { name: "Play Eldoria" }).click()
  await expect(page).toHaveURL(/\/game\/[\da-f-]{36}$/)
  return page.url()
}

test("signed-in Play creates a hero and reloads the same Harbor board", async ({ page }) => {
  const url = await startAdventure(page)
  await expect(page.getByRole("heading", { name: "Choose your hero" })).toBeVisible()
  await page.getByRole("button", { name: /The Knight/ }).click()
  await page.getByRole("button", { name: "Continue", exact: true }).click()
  await page.getByRole("textbox", { name: "Hero name" }).fill("Mira Vale")
  await page.getByRole("button", { name: "Begin", exact: true }).click()
  const board = page.getByRole("button", { name: "Walk in scene" })
  await expect(board).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL(url)
  await expect(board).toBeVisible()
  await page.goto("/")
  await expect(page.getByText(/Mira Vale · Harbor Docks/)).toBeVisible()
  await page.getByRole("link", { name: "Resume", exact: true }).click()
  await expect(page).toHaveURL(url)
  await expect(board).toBeVisible()
})

test("signed-in Resume reopens the existing unfinished hero", async ({ page }) => {
  const url = await startAdventure(page)
  await page.goto("/")
  await expect(page.getByText(/Hero in progress · Harbor Docks/)).toBeVisible()
  await page.getByRole("link", { name: "Resume", exact: true }).click()
  await expect(page).toHaveURL(url)
  await expect(page.getByRole("heading", { name: "Choose your hero" })).toBeVisible()
})
