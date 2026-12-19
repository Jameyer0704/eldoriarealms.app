import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

const src = readFileSync("components/legal/cookie-banner.tsx", "utf8")

describe("cookie banner clearance", () => {
  it("reserves document flow space while the bar is visible and keeps the bar on pricing routes", () => {
    expect(src).toMatch(/data-cookie-banner-spacer|reserveHeight|ResizeObserver/)
    expect(src).toMatch(/--eldoria-cookie-banner-height/)
    expect(src).toMatch(/data\.eldoriaOverlay|eldoriaOverlay/)
    expect(src).toMatch(/fixed inset-x-0 bottom-0/)
    expect(src).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(src).not.toMatch(/pathname === "\/pricing".*display:\s*none|hideBar.*\/pricing/)
    expect(src).not.toMatch(/pathname === "\/signup".*display:\s*none/)
    expect(src).toMatch(/pathname === "\/game"/)
  })
})