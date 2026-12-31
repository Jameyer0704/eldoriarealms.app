import { IDS } from "./ids"
import { checkpoint } from "./monitor"
import { expect, test } from "./fixtures"
import {
  activate,
  dismissTransientChrome,
  requireIds,
  sendFreeAction,
  startFromLanding,
  waitForNarrationSettled,
  waitForOpening,
} from "./session"

test.describe("Harbor Docks walk, talk, choice, free action", () => {
  test("walks the docks, talks to Nerissa, picks a numbered choice, types a free action", async ({
    page,
    monitor,
  }, testInfo) => {
    await startFromLanding(page, testInfo)
    await waitForOpening(page)
    await dismissTransientChrome(page)
    await requireIds(
      page,
      [IDS.worldCanvas, IDS.npcHotspotNerissa, IDS.dialogueOverlay],
      "Harbor walk and Nerissa talk need WorldCanvas, NPC hotspots, and the dialogue overlay in live play (E1 + WS-5).",
    )
    await checkpoint(page, testInfo, monitor, "01-harbor")

    const canvas = page.getByTestId(IDS.worldCanvas)
    const box = await canvas.boundingBox()
    expect(box, "WorldCanvas box").toBeTruthy()
    const walkX = box!.x + box!.width * 0.55
    const walkY = box!.y + box!.height * 0.62
    if (testInfo.project.metadata?.form === "phone") await page.touchscreen.tap(walkX, walkY)
    else await page.mouse.click(walkX, walkY)
    await checkpoint(page, testInfo, monitor, "02-walk")

    await activate(page.getByTestId(IDS.npcHotspotNerissa), testInfo)
    const dialogue = page.getByTestId(IDS.dialogueOverlay)
    await expect(dialogue).toBeVisible()
    await expect(dialogue).toContainText(/Nerissa/i)
    const dialogueBox = await dialogue.boundingBox()
    expect(dialogueBox, "dialogue overlay box").toBeTruthy()
    const uncovered = await page.evaluate(
      ({ x, y }) => {
        const node = document.elementFromPoint(x, y)
        return Boolean(node?.closest("[data-testid='dialogue-overlay']"))
      },
      {
        x: dialogueBox!.x + dialogueBox!.width / 2,
        y: dialogueBox!.y + Math.min(24, dialogueBox!.height / 2),
      },
    )
    expect(uncovered, "dialogue overlay must be unobstructed").toBe(true)
    await checkpoint(page, testInfo, monitor, "03-nerissa")

    const numbered = page.getByTestId(IDS.dialogueChoice).or(page.getByTestId(IDS.storyChoiceCard))
    await expect(numbered.first()).toBeVisible()
    await activate(numbered.first(), testInfo)
    await waitForNarrationSettled(page)
    await checkpoint(page, testInfo, monitor, "04-numbered-choice")

    await sendFreeAction(page, testInfo, "I ask who lit the last lantern.")
    await waitForNarrationSettled(page)
    await expect(page.getByTestId(IDS.storyFeed).or(page.getByText(/lantern/i)).first()).toBeVisible()
    await checkpoint(page, testInfo, monitor, "05-free-action")
  })
})
