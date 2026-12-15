import { test, expect } from "./local"

for (const [title, method] of [
  ["keyboard", "press"],
  ["touch", "tap"],
] as const) {
  test.describe(title, () => {
    test.use({ hasTouch: method === "tap" })
    test("the Salt Archive keeps a confirmed impression and the resulting verdict", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      const button = (name: RegExp) => page.getByRole("button", { name })
      const play = async (name: RegExp) => {
        const choice = button(name)
        if (method === "tap") await choice.tap()
        else await choice.press("Enter")
      }
      const fits = async () =>
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          320,
        )
      await page.goto("/dev/tideglass-preview")
      for (const name of [
        /Cast off/,
        /Align the tide lens/,
        /Ask for a dance/,
        /Hide the proof/,
        /Follow the bell/,
        /Melt the Wakeglass/,
        /Make plans/,
        /Break the silver/,
        /Take the tide stairs/,
      ])
        await play(name)
      await expect(page.getByRole("heading", { name: "Salt Archive" })).toBeFocused()
      await expect(button(/Press the seals/)).toBeDisabled()
      // Puzzle clues open independently of the folded travel map.
      await expect(button(/^Fold map$/)).toHaveAttribute("aria-expanded", "true")
      await play(/^Fold map$/)
      await play(/^Seals$/)
      await expect(button(/Lantern seal/)).toBeFocused()
      await expect(button(/Lantern seal/)).toBeInViewport()
      await play(/Moon seal/)
      await play(/Undo/)
      await expect(button(/Undo/)).toBeDisabled()
      await play(/Lantern seal/)
      await play(/^Journal$/)
      await play(/^Story$/)
      await expect(button(/^Show map$/)).toHaveAttribute("aria-expanded", "false")
      await play(/^Show map$/)
      await expect(button(/Lantern seal, position 1/)).toHaveAttribute("aria-pressed", "true")
      await play(method === "press" ? /Bell seal/ : /Moon seal/)
      await play(method === "press" ? /Moon seal/ : /Bell seal/)
      await expect(button(/Press the seals/)).toBeEnabled()
      await fits()
      await play(/Press the seals/)
      await expect(page.getByRole("heading", { name: "Hall of Echoes" })).toBeFocused()
      await page.reload()
      if (method === "press") {
        await expect(page.getByText("Mirror writ", { exact: true })).toBeVisible()
        await play(/File the mirror/)
      } else {
        await expect(button(/File the mirror/)).toHaveCount(0)
        await expect(button(/Deposit the/)).toHaveCount(0)
        await play(/Call Ysra/)
      }
      await page.reload()
      await expect(
        page.getByText(method === "press" ? /printed verdict/ : /letter in Ysra/),
      ).toBeVisible()
      await fits()
      await play(/Enter the Sunken Court/)
      await expect(
        page.getByText(method === "press" ? /Mirror writ · Filed/ : /enters palace service/),
      ).toBeVisible()
      await expect(page.getByText(/The Sunken Court · Next night/)).toBeVisible()
    })
  })
}
