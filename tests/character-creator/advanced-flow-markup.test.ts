import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("advanced creator flow markup", () => {
  it("uses a stable three-step total", () => {
    const src = read("components/character-creator/advanced-flow.tsx")
    expect(src).toMatch(/ADVANCED_CREATOR_STEP_COUNT = 3/)
    expect(src).toMatch(/step \{step\} of \{TOTAL_STEPS\}/)
    expect(src).not.toMatch(/isSpellcaster \? 6 : 5/)
    expect(src).not.toMatch(/of \{isSpellcaster/)
  })
})