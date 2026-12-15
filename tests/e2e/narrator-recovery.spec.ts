import { test, expect } from "./local"

for (const cutOff of [true, false]) {
  test(`narrator recovery · ${cutOff ? "missing confirmation" : "explicit interruption"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    const sent: string[] = []
    await page.route("**/api/dm/stream", (route) => {
      sent.push(route.request().postDataJSON().action)
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body:
          'data: {"type":"delta","text":"An unfinished reply"}\n\n' +
          (cutOff ? "" : 'data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n'),
      })
    })
    await page.goto("/dev/thread-preview")
    const input = page.getByRole("textbox", { name: "Player action" })
    const draft = "I ask which ferry is still waiting."
    await input.fill(draft)
    await input.press("Enter")
    const retry = page.getByRole("button", { name: "Retry action" })
    await expect(page.getByRole("button", { name: "Edit draft" })).toBeVisible()
    await expect(input).toHaveValue(draft)
    await expect(page.getByText("An unfinished reply")).toHaveCount(0)
    expect(sent).toEqual([draft])
    if (cutOff) {
      await expect(retry).toHaveCount(0)
      await expect(page.getByText(/Turn unconfirmed/)).toBeVisible()
      await page.getByRole("button", { name: "Refresh story" }).press("Enter")
      await expect(page.getByText(/Story refreshed/)).toBeVisible()
      await expect(input).toHaveValue(draft)
      expect(sent).toEqual([draft])
    } else {
      await retry.press("Enter")
      await expect(input).toHaveValue(draft)
      expect(sent).toEqual([draft, draft])
    }
    await page.getByRole("button", { name: "Edit draft" }).press("Enter")
    await expect(input).toBeFocused()
    await input.fill("I wait.")
    await expect(retry).toHaveCount(0)
    await expect(input).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}
