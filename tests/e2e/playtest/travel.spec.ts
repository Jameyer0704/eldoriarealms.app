import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  currentLocationText,
  dismissTransientChrome,
  requireIds,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

test.describe("travel by map and exit", () => {
  test("travels via the map and an exit, and locked Rivervale spends no turn", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)
    await requireIds(
      page,
      [IDS.mapOpen, IDS.mapDrawer, IDS.turnCounter, IDS.exitHotspot],
      "Map and exit travel need MapDrawer, turn counter, and WorldCanvas exits in live play (WS-5 / WS-6 / E1).",
    )
    await checkpoint(page, testInfo, monitor, "01-harbor")

    const turnsBefore = (await page.getByTestId(IDS.turnCounter).innerText()).trim()
    await activate(page.getByTestId(IDS.mapOpen), testInfo)
    const drawer = page.getByTestId(IDS.mapDrawer)
    await expect(drawer).toBeVisible()
    await checkpoint(page, testInfo, monitor, "02-map")

    const saltMarket = drawer.locator(`[data-testid="${IDS.mapPlace}"][data-location-id="loc_salt_market"], [data-testid="${IDS.mapPlace}"][data-location-id="loc-salt-market"]`)
    await expect(saltMarket.first()).toBeVisible()
    await activate(saltMarket.first(), testInfo)
    await waitForNarrationSettled(page)
    await expect
      .poll(async () => currentLocationText(page))
      .toMatch(/Salt Market/i)
    await checkpoint(page, testInfo, monitor, "03-map-travel")

    await activate(page.getByTestId(IDS.mapOpen), testInfo)
    const harbor = drawer.locator(`[data-location-id="loc_harbor_docks"], [data-location-id="loc-harbor-docks"]`)
    await activate(harbor.first(), testInfo)
    await waitForNarrationSettled(page)

    const exit = page.getByTestId(IDS.exitHotspot).first()
    await activate(exit, testInfo)
    await waitForNarrationSettled(page)
    await checkpoint(page, testInfo, monitor, "04-exit-travel")

    await activate(page.getByTestId(IDS.mapOpen), testInfo)
    const rivervale = drawer.getByTestId(IDS.mapPlace).filter({ hasText: /Rivervale|Lantern Bridge/i })
    await expect(rivervale.first()).toBeVisible()
    await expect(rivervale.first().getByTestId(IDS.mapLockBadge)).toBeVisible()
    const turnsAtLock = (await page.getByTestId(IDS.turnCounter).innerText()).trim()
    await activate(rivervale.first(), testInfo)
    await expect(page.getByTestId(IDS.mapTravelStatus)).toContainText(/lock|Rivervale|chapter/i)
    await expect(page.getByTestId(IDS.turnCounter)).toHaveText(turnsAtLock)
    expect(turnsAtLock.length).toBeGreaterThan(0)
    expect(turnsBefore.length).toBeGreaterThan(0)
    await checkpoint(page, testInfo, monitor, "05-rivervale-locked")
  })
})
