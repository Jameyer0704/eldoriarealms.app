import { randomUUID } from "node:crypto"
import type { Page } from "@playwright/test"
import { expect, test } from "./local"
import { withBrokenSceneBatch } from "./scene-batch-server"

// Opt in only on a loopback Next server with a disposable, migrated Postgres DB.
// No mail or model provider is required to reach the Harbor.
test.skip(process.env.ELDORIA_E2E_DB !== "1", "Needs the local database fixture")

async function startAdventure(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/signup")
  // The server renders the date field before React can record its changes.
  // The App Router attaches its route announcer in a client effect.
  await page.locator("next-route-announcer").waitFor({ state: "attached" })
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

async function createHero(page: Page) {
  await expect(page.getByRole("heading", { name: "Create your hero" })).toBeVisible()
  await page.getByRole("button", { name: /The Knight/ }).click()
  await page.getByRole("button", { name: "Continue to appearance", exact: true }).click()
  await page.getByRole("textbox", { name: "Hero name" }).fill("Mira Vale")
  await page.getByRole("button", { name: "Begin", exact: true }).click()
}

test("signed-in Play creates a hero and reloads the same Harbor board", async ({ page }) => {
  const url = await startAdventure(page)
  await createHero(page)
  const board = page.getByRole("button", { name: "Walk in scene" })
  await expect(board).toBeVisible()
  await expect(page.getByText(/interactive scenes couldn.t load/i)).toHaveCount(0)
  await page.reload()
  await expect(page).toHaveURL(url)
  await expect(board).toBeVisible()
  await page.goto("/")
  await expect(page.getByText(/Mira Vale · Harbor Docks/)).toBeVisible()
  await page.getByRole("link", { name: "Continue", exact: true }).click()
  await expect(page).toHaveURL(url)
  await expect(board).toBeVisible()
})

test("signed-in Continue reopens the existing unfinished hero", async ({ page }) => {
  const url = await startAdventure(page)
  await page.goto("/")
  await expect(page.getByText(/Hero in progress · Harbor Docks/)).toBeVisible()
  await page.getByRole("link", { name: "Continue", exact: true }).click()
  await expect(page).toHaveURL(url)
  await expect(page.getByRole("heading", { name: "Create your hero" })).toBeVisible()
})

// Opt in with a free loopback port. These cases start their own Next process.
test.describe("malformed scene batch", () => {
  const port = Number(process.env.ELDORIA_E2E_BATCH_PORT)
  test.skip(!port, "Needs an isolated build and a port for the offline journey server")
  test.describe.configure({ mode: "default", timeout: 90000 })
  test.use({ baseURL: `http://127.0.0.1:${port}` })

  for (const scope of ["partial", "whole"] as const) {
    test(`signed-in reload and Continue preserve the story after a ${scope} batch loss`, async ({
      page,
    }) => {
      await withBrokenSceneBatch(port, scope, async (repair) => {
        const url = await startAdventure(page)
        await createHero(page)
        const editor = page.getByRole("textbox", { name: /Player action|What do you do/i })
        const walk = page.getByRole("button", { name: "Walk in scene" })
        const notice = page
          .getByRole("status")
          .filter({ hasText: /interactive scenes couldn.t load/i })
        const reply = page.getByText(/a ferry ticket dated tomorrow/).first()
        async function checkDegradedBoard() {
          await expect(page).toHaveURL(url)
          await expect(editor).toBeEnabled()
          await expect(notice).toBeVisible()
          await expect(notice).toBeInViewport({ ratio: 1 })
          await expect(walk).toBeVisible({ visible: scope === "partial" })
          await expect(page.getByText(/Something went wrong loading this adventure/)).toHaveCount(0)
        }
        await checkDegradedBoard()
        await editor.fill("I inspect the brass ledger.")
        await page.getByRole("button", { name: "Send action" }).click()
        await expect(reply).toBeVisible({ timeout: 15000 })
        await expect(editor).toBeEnabled()
        await page.reload()
        await checkDegradedBoard()
        await expect(reply).toBeVisible()
        await page.goto("/")
        await expect(page.getByText(/Mira Vale · Harbor Docks/)).toBeVisible()
        await page.getByRole("link", { name: "Continue", exact: true }).click()
        await checkDegradedBoard()
        await expect(reply).toBeVisible()

        repair()
        await page.reload()
        await expect(page).toHaveURL(url)
        await expect(walk).toBeVisible()
        await expect(reply).toBeVisible()
        await expect(notice).toHaveCount(0)
      })
    })
  }
})
