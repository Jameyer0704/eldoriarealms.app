import type { Locator } from "@playwright/test"
import { test, expect } from "./local"

const landmarks = {
  "Harbor Docks": [130, 294],
  "Tide Observatory": [374, 126],
  "Moon Garden": [590, 273],
} as const

for (const phone of [true, false]) {
  test.describe(phone ? "320px harbor · touch" : "Desktop harbor · keyboard", () => {
    test.use({ hasTouch: phone })

    test(
      phone ? "Ysra’s ferry and a witness pact" : "Orren’s seal and a dance",
      async ({ page }) => {
        const width = phone ? 320 : 1280
        await page.setViewportSize({ width, height: phone ? 700 : 880 })
        await page.emulateMedia({ reducedMotion: phone ? "reduce" : "no-preference" })
        await page.goto("/dev/tideglass-preview")
        const harbor = page.getByRole("figure", { name: "Harbor map" })
        const hero = harbor.locator("[data-traveler]")
        const dialog = page.getByRole("dialog")
        const activate = (target: Locator) => (phone ? target.tap() : target.press("Enter"))
        const saved = () => page.evaluate(() => sessionStorage.getItem("dev-tideglass-fixture"))
        const moves = async () => JSON.parse((await saved()) ?? "null")?.moves

        async function arrive(place: keyof typeof landmarks) {
          await expect(page.getByRole("heading", { name: place, exact: true })).toBeVisible()
          await expect(harbor.locator('[aria-current="location"]')).toHaveText(place)
          // Test where the sprite's feet actually land, independently of the caption.
          await expect
            .poll(() =>
              hero.evaluate(
                (node, [x, y]) => {
                  const feet = node.getBoundingClientRect()
                  const chart = node
                    .closest("figure")!
                    .querySelector('svg[viewBox="0 0 720 420"]')!
                    .getBoundingClientRect()
                  const dx = feet.left + feet.width / 2 - chart.left - (chart.width * x) / 720
                  const dy = feet.bottom - chart.top - (chart.height * y) / 420
                  return Math.hypot(dx, dy)
                },
                [...landmarks[place]],
              ),
            )
            .toBeLessThan(2)
          await expect(hero).toBeVisible()
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width)
          const targets = await harbor.getByRole("button").evaluateAll((nodes) =>
            nodes.map((node) => {
              const { width, height } = node.getBoundingClientRect()
              return Math.min(width, height)
            }),
          )
          expect(Math.min(...targets)).toBeGreaterThanOrEqual(44)
        }

        async function preview(button: string, title: RegExp, line: RegExp) {
          const before = await saved()
          await activate(harbor.getByRole("button", { name: button, exact: true }))
          await expect(dialog).toHaveAccessibleName(title)
          await expect(dialog).toHaveAccessibleDescription(line)
          await expect(dialog.getByRole("heading", { name: title })).toBeFocused()
          expect(await saved()).toBe(before)
        }

        async function dismiss() {
          const before = await saved()
          if (phone) await activate(dialog.getByRole("button", { name: "Back to the harbor" }))
          else await page.keyboard.press("Escape")
          await expect(dialog).toHaveCount(0)
          expect(await saved()).toBe(before)
        }

        await arrive("Harbor Docks")
        expect(await saved()).toBeNull()
        // Hear the other witness out first. Opening either conversation is free.
        if (phone) await preview("Talk to Orren", /Orren Vale/, /minister’s seal/)
        else await preview("Talk to Ysra", /Ysra Venn/, /yellow shawl/)
        await dismiss()
        await preview(
          "Travel to Tide Observatory",
          /^Tide Observatory$/,
          /Who carries the register/,
        )
        await expect(dialog.getByRole("button", { name: /Cast off/ })).toBeVisible()
        await expect(dialog.getByRole("button", { name: /Trust Orren/ })).toBeVisible()
        expect(await saved()).toBeNull()

        // Capture the travel animation at commit time, without relying on a timed screenshot.
        // The open native dialog makes the chart inert in the accessibility tree.
        const motion = await page.locator("[data-traveler]").evaluateHandle((sprite) => {
          const layer = sprite.parentElement!
          const observed = { frames: 0 }
          const observer = new MutationObserver(() => {
            for (const animation of layer.getAnimations()) {
              if (animation.effect instanceof KeyframeEffect) {
                observed.frames = Math.max(observed.frames, animation.effect.getKeyframes().length)
              }
            }
            observer.disconnect()
          })
          observer.observe(layer, { attributes: true, attributeFilter: ["style"] })
          return observed
        })
        await activate(dialog.getByRole("button", { name: phone ? /Cast off/ : /Trust Orren/ }))
        await arrive("Tide Observatory")
        const frames = await motion.evaluate((observed) => observed.frames)
        await motion.dispose()
        if (phone) expect(frames).toBe(0)
        else expect(frames).toBeGreaterThan(2)
        expect(await moves()).toEqual([phone ? "ferry" : "writ"])
        await preview("Talk to Orren", /Astronomer/, phone ? /blue glass/ : /brass ring/)
        await dismiss()
        await preview("Travel to Moon Garden", /^Moon Garden$/, /trade your relic/)
        await activate(
          dialog.getByRole("button", {
            name: phone ? /Offer the Wakeglass/ : /Align the tide lens/,
          }),
        )
        await arrive("Moon Garden")
        if (phone) await preview("Talk to Ysra", /Ysra Venn/, /first pear/)
        else await preview("Talk to Orren", /Orren Vale/, /steps of every planet/)
        await dismiss()
        await preview("Travel to Harbor Docks", /^Harbor Docks$/, /Who will stand with you/)
        await activate(
          dialog.getByRole("button", { name: phone ? /Swear a witness pact/ : /Ask for a dance/ }),
        )
        await arrive("Harbor Docks")
        expect(await moves()).toEqual(
          phone ? ["ferry", "trade", "pact"] : ["writ", "align", "dance"],
        )
        const confirmed = await saved()
        await page.reload()
        await arrive("Harbor Docks")
        await expect(harbor.getByRole("button", { name: /^Travel to/ })).toHaveCount(0)
        await preview("Talk to Mara", /Bell keeper/, phone ? /ferry cleat/ : /red sealing wax/)
        await dismiss()
        await activate(page.getByRole("button", { name: "Journal", exact: true }))
        const log = page.getByRole("region", { name: "Voyage through Llerivalen" })
        await expect(log).toContainText(phone ? "register to Ysra" : "gave Orren the register")
        await expect(log).toContainText(phone ? "white thread" : "second dance")
        await expect(
          page.getByText(phone ? "Wakeglass · Spent" : "Seal of the Ninth Bell · Kept", {
            exact: true,
          }),
        ).toBeVisible()
        expect(await saved()).toBe(confirmed)
      },
    )
  })
}
