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
    expect(pg).toContain("[CHOICES]")
    expect(pg).toMatch(/Do not write an inline "You could/)
    expect(pg).not.toMatch(/optional choice hints/)
  })
})