import { IDS } from "./ids"
import { expect, test } from "./fixtures"
import { startFromLanding, waitForOpening } from "./session"

test("live play exposes the rebuild test id contract", async ({ page }, testInfo) => {
  await startFromLanding(page, testInfo)
  await waitForOpening(page)

  const required = [
    IDS.gameShell,
    IDS.worldCanvas,
    IDS.locationPlaque,
    IDS.storyFeed,
    IDS.storyChoiceCard,
    IDS.storyComposerInput,
    IDS.dialogueOverlay,
    IDS.mapOpen,
    IDS.inventoryOpen,
    IDS.questStep,
    IDS.settingsOpen,
    IDS.matureModeToggle,
  ]
  const missing: string[] = []
  for (const id of required) {
    if ((await page.getByTestId(id).count()) === 0) missing.push(id)
  }

  test.info().annotations.push({
    type: "missing-testids",
    description: missing.join(", ") || "none",
  })
  expect(missing, "rebuild play surface test ids").toEqual([])
})
