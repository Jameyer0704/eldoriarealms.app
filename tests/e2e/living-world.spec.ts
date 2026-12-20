import type { Locator } from "@playwright/test"
import { test, expect } from "./local"

for (const phone of [true, false]) {
  const width = phone ? 360 : 1280
  test.describe(phone ? "Touch · harbor outing" : "Keyboard · harbor outing", () => {
    test.use({ hasTouch: phone })

    test("a duel survives reload, then a second dance keeps Ysra’s promise", async ({ page }) => {
      await page.setViewportSize({ width, height: phone ? 780 : 880 })
      await page.goto("/dev/tideglass-preview")
      const activate = (node: Locator) => phone ? node.tap() : node.press("Enter")
      const choose = (name: RegExp) => activate(page.getByRole("button", { name }))
      const command = async (text: string) => {
        const input = page.getByRole("textbox", { name: "Explore Tideglass" })
        await input.fill(text)
        if (phone) await choose(/^Do this in Tideglass$/)
        else await input.press("Enter")
      }
      const capture = async (stage: string) => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        if (!process.env.CAPTURE_WORLD) return
        await page.screenshot({ path: `../living-${width}-${stage}.png`, animations: "disabled", fullPage: true })
      }
      const trial = (light: number, foe: number) =>
        expect(page.getByText(`Your light ${light}/5 · The Undertow ${foe}/8 · d20 rolled 8`, { exact: true })).toBeVisible()
      const travel = async (destination: string, decision: RegExp) => {
        const map = page.getByRole("figure", { name: "Harbor map" })
        await activate(map.getByRole("button", { name: "Travel to " + destination, exact: true }))
        await activate(page.getByRole("dialog").getByRole("button", { name: decision }))
        await expect(page.getByRole("heading", { name: destination, exact: true })).toBeVisible()
      }

      await command("Go to the bar")
      await expect(page.getByRole("heading", { name: "The Lantern & Lark" })).toBeVisible()
      await capture("bar")
      await choose(/^Talk to Miri/)
      await expect(page.getByText(/Miri turns a silver lantern/)).toBeVisible()
      await choose(/^Challenge the Undertow/)
      await choose(/^Cast spark/)
      await trial(4, 5)
      await capture("fight")
      await page.reload()
      await trial(4, 5)
      await choose(/^Cast spark/)
      await trial(3, 2)
      await choose(/^Cast spark/)
      await trial(3, 0)
      await expect(page.getByText(/You earned the Starling charm/)).toBeVisible()
      await expect(page.getByRole("button", { name: /^Cast spark/ })).toHaveCount(0)
      await capture("reward")
      await choose(/^Listen to the Starling charm/)
      await expect(page.getByText(/Two notes, two ways out/)).toBeVisible()
      await command("Fold the starling’s wings")
      await expect(page.getByText(/Two notes, two ways out/)).toHaveCount(0)
      await command("Listen to the Starling charm")
      await expect(page.getByText(/Two notes, two ways out/)).toBeVisible()
      await activate(page.getByText("Explore the harbor map"))
      const routes = page.getByRole("navigation", { name: "Harbor destinations" })
      await activate(routes.getByRole("button", { name: "Tower" }))
      await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeVisible()
      await choose(/^Back to Harbor Docks/)

      await travel("Tide Observatory", /Cast off/)
      await travel("Moon Garden", /Offer the Wakeglass/)
      await travel("Harbor Docks", /Ask for a dance/)
      if (phone) await command("Visit Moon Garden")
      else {
        await command("A note beneath the quay bell")
        await expect(page.getByRole("textbox", { name: "Ask Mara" })).toBeVisible()
        await command("Meet Ysra Venn for a second dance in Moon Garden")
      }
      await choose(/^Take the offered hand/)
      const date = page.getByRole("region", { name: "A second dance" })
      await expect(date).toContainText("Ysra Venn")
      await choose(/^Save me a seat on shore$/)
      await expect(date.getByRole("heading", { name: "The second cup" })).toBeVisible()
      await page.reload()
      await expect(date.getByRole("heading", { name: "The second cup" })).toBeVisible()
      await expect(date).toContainText("Blue teacup")
      await expect(page.getByRole("group", { name: "Choose a promise" })).toHaveCount(0)
      await capture("date")
    })
  })
}
