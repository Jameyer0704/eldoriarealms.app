import { IDS } from "./ids"
import { checkpoint, personaOf } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  dismissTransientChrome,
  startFromLanding,
  waitForOpening,
} from "./session"

test.describe("Mature Mode gate", () => {
  test("Mature Mode toggle is present and gated", async ({ page, monitor }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)

    const settings = page
      .getByTestId(IDS.settingsOpen)
      .or(page.getByRole("button", { name: "Game settings" }))
    await activate(settings.first(), testInfo)

    const toggle = page.getByTestId(IDS.matureModeToggle).or(page.locator("#mature"))
    await expect(toggle.first()).toBeVisible()
    await expect(page.getByText(/Mature Mode/i).first()).toBeVisible()

    const control = toggle.first()
    const disabled =
      (await control.isDisabled().catch(() => false)) ||
      (await control.getAttribute("aria-disabled")) === "true" ||
      (await control.getAttribute("data-gated")) === "true"
    const helper = page.getByText(/signed-in 18\+|18 or older|Requires a signed-in/i)
    await expect(helper.first()).toBeVisible()
    if (personaOf(testInfo) === "guest") {
      expect(disabled, "guest Mature Mode must stay gated").toBe(true)
    }

    // Read-only: do not click or toggle Mature Mode.
    await expect(control).toBeVisible()
    await checkpoint(page, testInfo, monitor, "mature-mode-readonly")
  })
})
