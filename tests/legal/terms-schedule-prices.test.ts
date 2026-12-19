import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

describe("terms pricing schedule", () => {
  it("shows plan and pack prices with two decimal places like /pricing", () => {
    const src = readFileSync("components/legal/eldoria-terms-schedule.tsx", "utf8")
    expect(src).toMatch(/formatUsd\(plan\.priceUsd\)/)
    expect(src).toMatch(/formatUsd\(plan\.annualPriceUsd\)/)
    expect(src).toMatch(/formatUsd\(pack\.priceUsd\)/)
    expect(src).toMatch(/minimumFractionDigits: 2/)
  })
})