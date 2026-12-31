import { test as base } from "@playwright/test"
import { attachMonitor, type MonitorState } from "./monitor"

export const test = base.extend<{ monitor: MonitorState }>({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "eldoria_cookie_prefs",
        JSON.stringify({ v: 1, analytics: false }),
      )
    })
    await use(page)
  },
  monitor: async ({ page }, use) => {
    await use(attachMonitor(page))
  },
})

export { expect } from "@playwright/test"
