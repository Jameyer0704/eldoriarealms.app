import { describe, expect, it } from "vitest"
import { buildNarrationStyleGuide } from "@/lib/ai/narration-style"

describe("narration style guide", () => {
  it("uses second person present in PG-13 and mature guides", () => {
    const pg = buildNarrationStyleGuide(false, "anyone")
    const mature = buildNarrationStyleGuide(true, "anyone")
    expect(pg.toLowerCase()).toContain("second person")
    expect(mature.toLowerCase()).toContain("second person")
    expect(pg).not.toMatch(/third-person/i)
    expect(mature).not.toMatch(/third-person/i)
  })

  it("asks standard beats for [CHOICES] instead of an inline You could list", () => {
    const pg = buildNarrationStyleGuide(false, "anyone")
    expect(pg).toContain("End every non-roll beat with [CHOICES] and exactly 3 distinct actions.")
    expect(pg).not.toMatch(/You could/)
    expect(pg).not.toMatch(/optional choice hints/)
  })

  it("leaves the mature fade-to-black line unchanged", async () => {
    const fs = await import("node:fs")
    const src = fs.readFileSync("lib/ai/narration-style.ts", "utf8")
    expect(src).toContain("Style is subordinate to the server-resolved CONTENT MODE")
  })
})