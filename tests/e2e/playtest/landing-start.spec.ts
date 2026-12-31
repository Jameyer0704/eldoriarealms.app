import { IDS } from "./ids"
import { checkpoint, personaOf } from "./monitor"
import { expect, test } from "./fixtures"
import { startFromLanding, waitForOpening } from "./session"

test.describe("landing to play opening", () => {
  test("starts from the landing page and shows the opening", async ({
    page,
    monitor,
  }, testInfo) => {
    await page.goto("/")
    await checkpoint(page, testInfo, monitor, "01-landing")

    await startFromLanding(page, testInfo)
    const opened = Date.now()
    await waitForOpening(page)
    const openingMs = Date.now() - opened
    test.info().annotations.push({
      type: "opening-ms",
      description: `${personaOf(testInfo)} ${openingMs}ms`,
    })

    expect(openingMs, "opening should appear under 3s").toBeLessThan(3000)
    await checkpoint(page, testInfo, monitor, "02-opening")

    const plaque = page.getByTestId(IDS.locationPlaque)
    if ((await plaque.count()) > 0) {
      await expect(plaque.first()).toContainText(/Harbor Docks/i)
    } else {
      await expect(
        page
          .getByRole("region", { name: /Harbor Docks/i })
          .or(page.getByRole("status", { name: /Exploring Harbor Docks/i }))
          .first(),
      ).toBeVisible()
    }
  })
})
