import { test, expect } from "./local"

for (const route of ["lanterns", "winter", "song"]) {
  test(`The Bell Below · ${route} ending survives a phone reload and court entry`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    const play = async (name: RegExp) => page.getByRole("button", { name }).press("Enter")
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      )
    await page.goto("/dev/tideglass-preview")
    await play(/Cast off/)
    await play(route === "lanterns" ? /Align the tide lens/ : /Offer the Wakeglass/)
    await play(route === "winter" ? /Ask for a dance/ : /Take Orren/)
    await play(route === "winter" ? /Sign the joint/ : /Hide the proof/)
    await play(/Follow the bell/)
    await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
    await play(/^Show map$/)
    await expect(page.getByRole("button", { name: /Tide Observatory/ })).toHaveAttribute(
      "aria-current",
      "location",
    )
    await fits()
    await expect(page.getByRole("button", { name: /Dive through/ })).toContainText(
      route === "winter" ? "Roll 6 or higher · 75% chance" : "Roll 10 or higher · 55% chance",
    )
    if (route === "lanterns") await play(/Melt the Wakeglass/)
    else {
      await expect(page.getByRole("button", { name: /Melt/ })).toHaveCount(0)
      await play(/Dive through/)
    }
    await page.reload()
    await expect(page.getByRole("heading", { name: "Moon Garden" })).toBeVisible()
    await play(
      route === "song" ? /Keep the last note/ : route === "winter" ? /Make plans/ : /Offer a truce/,
    )
    await play(/^Journal$/)
    await expect(page.getByText(/Neris Reed, 46/)).toBeVisible()
    await expect(
      page.getByText(route === "winter" ? /Partners/ : route === "song" ? /Rivals/ : /Reconciled/),
    ).toBeVisible()
    await fits()
    await play(/Return to Lantern Quay/)
    await expect(page.getByRole("heading", { name: "Lantern Quay" })).toBeFocused()
    await play(
      route === "song" ? /Give the bell/ : route === "winter" ? /Sing with/ : /Break the silver/,
    )
    await page.reload()
    await expect(
      page.getByText(
        route === "song" ? /A year later/ : route === "winter" ? /pear wine/ : /one-way ticket/,
      ),
    ).toBeVisible()
    await fits()
    await play(/Enter the Sunken Court/)
    await expect(page.getByText(/The Sunken Court · Next night/)).toBeVisible()
    await expect(page.getByRole("button", { name: /Follow the bell/ })).toHaveCount(0)
  })
}
