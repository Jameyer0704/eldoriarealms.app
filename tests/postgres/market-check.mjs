import { expect } from "@playwright/test"

// Enter with an unsent draft and the delivered Finch open in the journal.
export async function checkMarket({ page, ferry, sheet, restoredInput, fits }) {
  const corner = sheet.locator("summary").filter({ hasText: "A folded corner · Ysra Venn" })
  await corner.press("Enter")
  const replies = sheet.getByRole("group", { name: "Unfold a reply" })
  const truth = replies.getByRole("button", { name: "Tell the truth" })
  const courage = replies.getByRole("button", { name: "Ask for a small courage" })
  const answer = sheet.getByRole("status").filter({ hasText: /same knot|signed the whole/ })
  await truth.press("Space")
  await expect(truth).toHaveAttribute("aria-pressed", "true")
  await expect(answer).toContainText("same knot six times")
  await courage.tap()
  await expect(truth).toHaveAttribute("aria-pressed", "false")
  await expect(courage).toHaveAttribute("aria-pressed", "true")
  await expect(answer).toContainText("signed the whole of my name")
  await fits()
  await corner.press("Space")

  const market = sheet.getByRole("region", { name: "Night market", exact: true })
  await expect(market).toBeHidden()
  await sheet.locator("summary").filter({ hasText: "Visit the night market" }).press("Enter")
  const place = ferry ? "The lantern-glass arcade" : "The tide-stairs night market"
  await expect(market.getByRole("heading", { name: place })).toBeVisible()
  await expect(market).toContainText("Edda Noll")
  const listen = market.getByRole("button", {
    name: ferry ? /Ask how the bird was mended/ : /Hear the dockhands/,
  })
  const trade = market.getByRole("button", {
    name: ferry ? /Offer to share the late tea/ : /Ask Edda to trade/,
  })
  const outcome = market.getByRole("status")
  await expect(outcome).toBeEmpty()
  await listen.press("Enter")
  await expect(listen).toHaveAttribute("aria-pressed", "true")
  await expect(outcome).toContainText(ferry ? "pale seam" : "A dockhand")
  await trade.tap()
  await expect(listen).toHaveAttribute("aria-pressed", "false")
  await expect(trade).toHaveAttribute("aria-pressed", "true")
  await expect(outcome).toContainText(ferry ? "second cup" : "SAFE PASSAGE")
  await fits()
  await expect.poll(() => sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  if (process.argv.includes("--capture-market")) {
    // Keep the phone width while allowing the whole region to fit inside the scrollable sheet.
    const viewport = page.viewportSize()
    try {
      const height = await market.evaluate((el) => Math.ceil(el.scrollHeight / 0.92) + 120)
      await page.setViewportSize({
        width: viewport.width,
        height: Math.max(viewport.height, height),
      })
      await market.screenshot({ path: `test-results/market-${ferry ? "bond" : "town"}.png` })
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  async function lightBeacon() {
    await market.locator("summary").filter({ hasText: "Light the harbor signal" }).press("Enter")
    const lamp = market.getByRole("region", { name: "Harbor signal" })
    const shutter = (name) => lamp.getByRole("button", { name, exact: true })
    await shutter("Boat").press("Space")
    await expect(lamp).toContainText("Try again")
    await shutter(ferry ? "Wave" : "Star").tap()
    await shutter("Boat").press("Enter")
    await shutter(ferry ? "Star" : "Wave").tap()
    await expect(lamp).toContainText("Signal received")
    await expect(lamp).toContainText(ferry ? "two empty cups" : "empty berth")
    await fits()
    await expect.poll(() => sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    return market.getByRole("button", { name: /Preview a follow-up/ })
  }
  const protectedDraft = await lightBeacon()
  await expect(protectedDraft).toBeDisabled()
  await market.getByRole("button", { name: "Return to the story" }).press("Enter")
  await expect(sheet).toBeHidden()
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue("I keep my own draft.")
  await restoredInput.fill("")
  await page.getByRole("button", { name: /Tideglass journal/ }).tap()
  await sheet.locator("summary").filter({ hasText: "Visit the night market" }).press("Enter")
  await trade.press("Space")
  const followUp = await lightBeacon()
  await followUp.press("Enter")
  await expect(sheet).toBeHidden()
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue(ferry ? /keeper of the kettle/ : /nameless berth/)
  const signalDraft = await restoredInput.inputValue()
  await restoredInput.fill("I keep my own draft.")
  await page.getByRole("button", { name: /Tideglass journal/ }).tap()
  await expect(sheet).toBeVisible()
  await expect(market).toBeHidden()
  return signalDraft
}
