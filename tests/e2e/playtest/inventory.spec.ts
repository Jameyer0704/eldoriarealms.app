import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  dismissTransientChrome,
  requireIds,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

test.describe("pickup and inventory", () => {
  test("picks up the salt glass bead and shows it in the pack", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)
    await requireIds(
      page,
      [IDS.worldCanvas, IDS.itemHotspotBead, IDS.inventoryOpen, IDS.inventoryPanel, IDS.inventoryItem],
      "Pickup needs WorldCanvas item hotspots and inventory test ids in live play (E1 + WS-5).",
    )
    await checkpoint(page, testInfo, monitor, "01-harbor")

    await activate(page.getByTestId(IDS.itemHotspotBead), testInfo)
    await waitForNarrationSettled(page)
    await activate(page.getByTestId(IDS.inventoryOpen), testInfo)
    const panel = page.getByTestId(IDS.inventoryPanel)
    await expect(panel).toBeVisible()
    await expect(panel.getByTestId(IDS.inventoryItem).filter({ hasText: /salt glass bead/i })).toBeVisible()
    await checkpoint(page, testInfo, monitor, "02-bead-in-pack")
  })
})
