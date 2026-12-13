import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/legal/cookie-banner.tsx", "utf8")

describe("cookie banner markup", () => {
  it("is a short opaque bar with one row of choices", () => {
    expect(src).toMatch(/aria-label="Cookie consent"/)
    expect(src).toMatch(/Accept/)
    expect(src).toMatch(/Decline/)
    expect(src).toMatch(/Manage/)
    expect(src).toMatch(/min-h-\[44px\]/)
    expect(src).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(src).toMatch(/max-h-\[84px\]/)
    expect(src).toMatch(/bg-background/)
    expect(src).toMatch(/flex-nowrap/)
    expect(src).toMatch(/onAccept/)
    expect(src).toMatch(/onReject/)
    expect(src).toMatch(/pathname === "\/game" \|\| pathname\.startsWith\("\/game\/"\)/)
    expect(src).not.toMatch(/panel-ornate/)
    expect(src).not.toMatch(/flex-col sm:flex-row/)
    expect(src).not.toMatch(/Accept analytics|Reject analytics/)
    expect(src).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)
  })
})