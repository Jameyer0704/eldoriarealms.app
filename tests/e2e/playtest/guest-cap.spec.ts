import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  dismissTransientChrome,
  sendFreeAction,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

const GUEST_TURN_CAP = 4

test.describe("guest turn cap", () => {
  test("prompts signup when guest turns are used up @guest-only", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)

    const capPrompt = page
      .getByTestId(IDS.guestCapPrompt)
      .or(page.getByRole("heading", { name: "Guest turns used up" }))
    const saveNudge = page.getByRole("heading", { name: "Save your story" })
    const notNow = page.getByRole("button", { name: "Not now" })

    for (let turn = 1; turn <= GUEST_TURN_CAP; turn += 1) {
      if (await notNow.isVisible().catch(() => false)) {
        await notNow.click()
      }
      if (await capPrompt.first().isVisible().catch(() => false)) break
      await sendFreeAction(page, testInfo, `I look around the quay. Turn ${turn}.`)
      await waitForNarrationSettled(page)
      await checkpoint(page, testInfo, monitor, `turn-${turn}`)
    }

    if (await notNow.isVisible().catch(() => false)) {
      await notNow.click()
      await sendFreeAction(page, testInfo, "I look around the quay. Last guest turn.")
      await waitForNarrationSettled(page)
    }

    await expect(capPrompt.first()).toBeVisible({ timeout: 15_000 })
    await expect(saveNudge).toHaveCount(0)
    const signup = page
      .getByTestId(IDS.guestCapSignup)
      .or(page.getByRole("link", { name: /Create free account|Sign up/i }))
    await expect(signup.first()).toBeVisible()
    await checkpoint(page, testInfo, monitor, "cap-prompt")
  })
})
