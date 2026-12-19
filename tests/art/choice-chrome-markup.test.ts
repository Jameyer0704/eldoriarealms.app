import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

const src = readFileSync("components/story/story-choice-cards.tsx", "utf8")

describe("choice card chrome", () => {
  it("shows stake labels only when the narrator tagged a lane", () => {
    expect(src).toMatch(/stake !== null \?/)
    expect(src).not.toMatch(/stakeDisplayLabel\(stake\)\}<\/span>\s*<\/button>/)
  })

  it("meets mobile tap height and colors stakes with accent bars", () => {
    expect(src).toContain("min-h-[52px]")
    expect(src).toContain("border-l-[3px]")
    expect(src).toContain('stake === "heart"')
    expect(src).toContain("border-l-romance")
  })
})