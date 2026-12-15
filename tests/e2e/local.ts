import { test as base, expect } from "@playwright/test"

// Never run the dev fixtures against a hosted game.
export const test = base.extend({
  page: async ({ page, baseURL }, runPage) => {
    if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname))
      throw new Error("Use the local fixture server")
    await page.setViewportSize({ width: 360, height: 780 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.addInitScript(() =>
      localStorage.setItem("eldoria_cookie_prefs", JSON.stringify({ v: 1, analytics: false })),
    )
    await page.route("**/api/art/**", (route) => route.fulfill({ status: 404 }))
    await runPage(page)
  },
})
export { expect }
