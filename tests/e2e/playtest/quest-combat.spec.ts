import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  currentQuestStep,
  dismissTransientChrome,
  requireIds,
  sendFreeAction,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

test.describe("main quest and combat", () => {
  test("advances past trace-buyer at Maren Manor with Lord Cael @signed-in-only", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)

    await requireIds(
      page,
      [IDS.mapOpen, IDS.mapDrawer, IDS.questStep, IDS.worldCanvas],
      "Quest progress needs live MapDrawer, WorldCanvas, and quest-step (WS-5 + E1).",
    )
    await checkpoint(page, testInfo, monitor, "00-ready")

    await activate(page.getByTestId(IDS.mapOpen), testInfo)
    const manor = page
      .getByTestId(IDS.mapDrawer)
      .locator('[data-location-id="loc_maren_manor"], [data-location-id="loc-maren-manor"]')
    test.fixme(
      (await manor.count()) === 0,
      "Maren Manor is not reachable on the live map until the main quest opens Chapter travel.",
    )
    await activate(manor.first(), testInfo)
    await waitForNarrationSettled(page)
    await checkpoint(page, testInfo, monitor, "01-manor")

    const before = await currentQuestStep(page)
    await sendFreeAction(page, testInfo, "I confront Lord Cael Maren about the forged wax.")
    await waitForNarrationSettled(page)
    const after = await currentQuestStep(page)
    expect(after, "quest should leave trace-buyer").not.toMatch(/trace-buyer/i)
    expect(before.length + after.length).toBeGreaterThan(0)
    await checkpoint(page, testInfo, monitor, "02-trace-buyer-advanced")
  })

  test("fights a combat encounter through victory and keeps the loot @signed-in-only", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)

    await requireIds(
      page,
      [IDS.combatPanel, IDS.combatActionCard, IDS.inventoryOpen, IDS.inventoryPanel],
      "Combat needs the in-world combat strip mounted in live play (E4 + WS-5).",
    )
    await checkpoint(page, testInfo, monitor, "00-ready")

    const panel = page.getByTestId(IDS.combatPanel)
    test.fixme(
      !(await panel.isVisible().catch(() => false)),
      "No combat encounter is active after start; live play does not yet spawn a fight from the playtest path.",
    )

    for (let i = 0; i < 12; i += 1) {
      if (await page.getByTestId(IDS.combatOutcome).isVisible().catch(() => false)) break
      const attack = page.getByTestId(IDS.combatActionCard).filter({ hasText: /attack/i }).first()
      if (await attack.isVisible().catch(() => false)) await activate(attack, testInfo)
      await page.waitForTimeout(400)
    }

    await expect(page.getByTestId(IDS.combatOutcome)).toContainText(/victory|won|defeated/i)
    await activate(page.getByTestId(IDS.inventoryOpen), testInfo)
    await expect(page.getByTestId(IDS.inventoryPanel).getByTestId(IDS.inventoryItem).first()).toBeVisible()
    await checkpoint(page, testInfo, monitor, "03-combat-loot")
  })
})
