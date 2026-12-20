import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/legal/cookie-banner.tsx", "utf8")

describe("cookie banner markup", () => {
  it("is a slim row with the full sentence and one accept control", () => {
    expect(src).toMatch(/aria-label="Cookie consent"/)
    expect(src).toMatch(/Accept/)
    expect(src).toMatch(/Options/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(src).toMatch(/body\.style\.paddingBottom/)
    expect(src).toMatch(/break-words/)
    expect(src).toMatch(/bg-background/)
    expect(src).toMatch(/onAccept/)
    expect(src).toMatch(/pathname === "\/game"/)
    expect(src).toMatch(/pathname\.startsWith\("\/game\/"\)/)
    expect(src).toMatch(/hideBar/)
    expect(src).not.toMatch(/truncate/)
    expect(src).not.toMatch(/max-h-\[84px\]/)
    expect(src).not.toMatch(/flex-nowrap/)
    expect(src).not.toMatch(/Decline/)
    expect(src).not.toMatch(/panel-ornate/)
    expect(src).not.toMatch(/Accept analytics|Reject analytics/)
    expect(src).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)
  })
})
