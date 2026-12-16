import { expect, test } from "./local"

for (const route of [
  {
    decision: /Exchange the mirror writ/,
    result: /Exchanged · Ysra Venn is free/,
    question: /try a waltz/,
    lead: /Trace the release/,
    hint: /peculiar slant/,
    item: "Copper signature plate",
    followUp: /other eleven/,
    where: /Harbor Docks · Partners/,
    goal: /signed the release/,
  },
  {
    decision: /Agree on a window signal/,
    result: /repeats the warning/,
    question: /who’s answering me/,
    lead: /Answer the customs house/,
    hint: /shutter below/,
    item: "Blue glass lens",
    followUp: /on the water/,
    where: /Witness chambers · Oathkeepers/,
    goal: /Trace the answering light/,
  },
  {
    decision: /Sign for alternate nights/,
    result: /two brass keys/,
    question: /try the second key/,
    lead: /Compare the keys/,
    hint: /every key issued/,
    item: "Wax key impression",
    followUp: /leave a boat/,
    where: /Off duty at Harbor Docks · Oathkeepers/,
    goal: /Compare both signatures/,
  },
]) {
  const release = route.decision.source.startsWith("Exchange")
  const miss = route.decision.source.startsWith("Agree")
  test.describe(route.decision.source, () => {
    test.use({ hasTouch: !release })
    for (const investigate of [false, true])
      test(`reopens the watch, return and letter ${investigate ? "with evidence" : "without investigating"}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 680 })
        const button = (name: RegExp) => page.getByRole("button", { name })
        const play = async (name: RegExp) => {
          if (release) await button(name).press("Enter")
          else await button(name).tap()
        }
        const fits = async () =>
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(320)
        await page.goto("/dev/tideglass-preview")
        for (const name of [
          release ? /Cast off/ : /Trust Orren/,
          /Align the tide lens/,
          release ? /Ask for a dance/ : /Swear a witness pact/,
          /Hide the proof/,
          /Follow the bell/,
          /^Melt the/,
          release ? /Make plans/ : /Join the witness threads/,
          /Break the silver/,
          /Take the tide stairs/,
          /Lantern seal/,
          miss ? /Moon seal/ : /Bell seal/,
          miss ? /Bell seal/ : /Moon seal/,
          /Press the seals/,
          /^Call /,
          /^Visit /,
        ])
          await play(name)
        const heading = page.getByRole("heading", { name: "Witness chambers" })
        await expect(heading).toBeFocused()
        await page.reload()
        await expect(heading).toBeVisible()
        await expect(page.locator("figcaption")).toContainText(
          release ? "Ysra’s window" : "Orren’s star",
        )
        expect(
          await page.locator("figure").evaluate((el) => el.getAnimations({ subtree: true }).length),
        ).toBe(0)
        await expect(button(/Exchange the mirror/)).toHaveCount(miss ? 0 : 1)
        await fits()
        await expect(button(/^Fold map$/)).toHaveAttribute("aria-expanded", "true")
        await play(/^Fold map$/)
        await play(/^Choices$/)
        const first = button(miss ? /Sign for alternate/ : /Exchange the mirror/)
        await expect(first).toBeFocused()
        await expect(first).toBeInViewport()
        await play(route.decision)
        await expect(page.getByRole("heading", { name: "Harbor Docks" })).toBeFocused()
        await page.reload()
        await expect(page.getByText(route.result)).toBeVisible()
        await play(/^Journal$/)
        await expect(page.getByText(route.where)).toBeVisible()
        await expect(page.getByText(route.goal)).toBeVisible()
        if (release) await expect(page.getByText("Mirror writ · Exchanged")).toBeVisible()
        await fits()
        await play(/^Story$/)
        if (investigate) {
          // The unanswered quay clue must be visible without reopening the map.
          await expect(button(/^Fold map$/)).toHaveAttribute("aria-expanded", "true")
          await play(/^Harbor Docks/)
          await expect(page.getByText(route.hint)).toBeVisible()
          await play(route.lead)
          await expect(page.getByText(route.item, { exact: true })).toBeVisible()
          await page.reload()
          await expect(page.getByText(route.item, { exact: true })).toBeVisible()
          await expect(button(/^Show map$/)).toHaveAttribute("aria-expanded", "false")
          await expect(button(route.lead)).toHaveCount(0)
          await fits()
        }
        await play(/Enter the Sunken Court/)
        const letter = page.getByText(release ? "Letter from Ysra Venn" : "Letter from Orren Vale")
        await expect(letter).toBeVisible()
        await page.reload()
        if (release) await letter.press("Enter")
        else await letter.tap()
        await expect(page.getByText(investigate ? route.followUp : route.question)).toBeVisible()
        await expect(page.getByText(route.item + " · Evidence")).toHaveCount(investigate ? 1 : 0)
        await fits()
      })
  })
}
