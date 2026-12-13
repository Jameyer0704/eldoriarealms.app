import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/game/difficulty-picker.tsx", "utf8")

describe("difficulty picker markup", () => {
  it("keeps the three modes and adds a one-row pills variant", () => {
    expect(src).toMatch(/aria-label="Campaign difficulty"/)
    expect(src).toMatch(/Story/)
    expect(src).toMatch(/Standard/)
    expect(src).toMatch(/Hard/)
    expect(src).toMatch(/Fights bend so the tale continues\./)
    expect(src).toMatch(/variant\?: "cards" \| "pills"/)
    expect(src).toMatch(/variant === "pills"/)
    expect(src).toMatch(/rounded-full/)
    expect(src).toMatch(/min-h-\[44px\]/)
    expect(src).not.toMatch(/mature|nsfw|21\+|18\+|adult|erotica/i)
  })
})