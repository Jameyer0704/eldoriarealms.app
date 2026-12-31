import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  currentLocationText,
  currentQuestStep,
  dismissTransientChrome,
  sendFreeAction,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

test.describe("save, reload, resume", () => {
  test("reloads at the same location and quest step", async ({ page, monitor }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)
    await sendFreeAction(page, testInfo, "I look around the quay.")
    await waitForNarrationSettled(page)
    await checkpoint(page, testInfo, monitor, "01-before-save")

    const location = await currentLocationText(page)
    const quest = await currentQuestStep(page)
    const url = page.url()

    const save = page.getByTestId(IDS.saveExit).or(page.getByRole("button", { name: "Save and exit to lobby" }))
    if (await save.first().isVisible().catch(() => false)) {
      await activate(save.first(), testInfo)
      await page.goto("/")
      await checkpoint(page, testInfo, monitor, "02-lobby")
    }

    await page.goto(url)
    await waitForOpening(page)
    await page.reload()
    await waitForOpening(page)
    await checkpoint(page, testInfo, monitor, "03-resumed")

    expect(await currentLocationText(page)).toContain(location.split("·").pop()?.trim() || "Harbor")
    const resumedQuest = await currentQuestStep(page)
    if (quest) expect(resumedQuest).toContain(quest.slice(0, 24))
    await expect(page).toHaveURL(url)
  })
})
