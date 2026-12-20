import { test, expect } from "./local"

test("a returning phone player reads chapter outcomes and finds their witness and places", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto("/dev/thread-preview")
  await expect(page.getByRole("button", { name: /Open menu/ })).toBeEnabled()
  await page.getByRole("button", { name: /Open menu/ }).press("Enter")
  const menu = page.getByRole("tablist", { name: "Game menu" })
  await menu.getByRole("tab", { name: "Story" }).press("Enter")
  const tools = page.getByRole("button", { name: "Reading tools" })
  const chapters = page.getByRole("button", { name: "Chapters", exact: true })
  await expect(tools).toHaveAttribute("aria-expanded", "false")
  await expect(chapters).toHaveCount(0)
  await tools.press("Enter")
  await chapters.press("Space")
  await expect(chapters).toHaveAttribute("aria-expanded", "true")
  await page.getByRole("button", { name: "Recap", exact: true }).press("Enter")
  await expect(chapters).toHaveAttribute("aria-expanded", "false")
  await tools.press("Space")
  await expect(chapters).toHaveCount(0)
  const voyage = page.getByRole("region", { name: "Voyage through Llerivalen" })
  await expect(voyage.getByText(/winter duet with Orren/)).toBeInViewport()
  await expect(page.getByRole("tabpanel", { name: "Quests" }).getByText("Keep your name on the ledger", { exact: true })).toBeVisible()
  await expect(voyage.getByText("The Salt Archive")).toHaveCount(0)
  await voyage.locator("summary").filter({ hasText: "The Bell Below" }).press("Enter")
  await expect(voyage.getByText(/owe the harbor/)).toBeVisible()
  // The journal and the surrounding drawer each have their own Bonds tab.
  const journal = page.getByRole("tablist", { name: "Journal sections" })
  await journal.getByRole("tab", { name: "Bonds" }).press("Enter")
  await expect(page.getByText("Orren Vale · Oathkeepers", { exact: true })).toBeVisible()
  await expect(page.getByText(/You braid your witness threads together/)).toBeVisible()
  await journal.getByRole("tab", { name: "Places" }).press("Enter")
  await expect(page.getByText("Moon Garden", { exact: true })).toBeVisible()
  await journal.getByRole("tab", { name: "Choices" }).press("Enter")
  await expect(page.getByText(/owe the harbor/)).toBeVisible()
  expect(await menu.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("the keyboard search shortcut still opens the journal directly", async ({ page }) => {
  await page.goto("/dev/thread-preview")
  await expect(page.getByRole("button", { name: /Open menu/ })).toBeEnabled()
  await page.keyboard.press("Control+k")
  await expect(page.getByRole("tab", { name: "Story", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  await expect(page.locator("[data-story-search=true]:visible")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Search story" })).toBeFocused()
})

test("the journal changes its lead after a reload and groups choices by chapter", async ({
  page,
}) => {
  await page.goto("/dev/tideglass-preview")
  const play = async (name: RegExp) => page.getByRole("button", { name }).press("Enter")
  await play(/^Journal$/)
  await expect(page.getByText("Choose who carries the register.")).toBeVisible()
  await play(/^Story$/)
  for (const choice of [
    /Cast off/,
    /Align the tide/,
    /Swear a witness/,
    /Hide the proof/,
    /Follow the bell/,
  ])
    await play(choice)
  await page.reload()
  await play(/^Journal$/)
  const voyage = page.getByRole("region", { name: "Voyage through Llerivalen" })
  await expect(voyage.getByText(/Dive for the clapper/)).toBeVisible()
  await expect(voyage.getByText("In progress")).toBeVisible()
  await voyage.locator("summary").filter({ hasText: "Tideglass" }).press("Enter")
  await expect(voyage.getByText(/You slipped the tide register/)).toBeVisible()
  await expect(voyage.getByText(/Salt Archive/)).toHaveCount(0)
})
