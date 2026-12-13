import { describe, expect, it } from "vitest"
import fs from "node:fs"

const src = fs.readFileSync("components/game/custom-world-builder.tsx", "utf8")

describe("custom world builder markup", () => {
  it("is a 3-step 16px form with the six settings and six companions", () => {
    for (const label of [
      "High Fantasy Kingdom",
      "Gothic Court",
      "Arcane Academy",
      "Pirate Archipelago",
      "Cozy Village",
      "Ashen Frontier",
      "Rival Knight",
      "Velvet Spy",
      "Brooding Mage",
      "Warm Innkeeper",
      "Rogue Scholar",
      "Oathbound Guardian",
    ]) {
      expect(src).toContain(label)
    }
    expect(src).toMatch(/Step 1 of 3/)
    expect(src).toMatch(/Step 2 of 3/)
    expect(src).toMatch(/Step 3 of 3/)
    expect(src).toMatch(/Opening hook/)
    expect(src).toMatch(/maxLength=\{300\}/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/Begin this world/)
    expect(src).toMatch(/aria-pressed/)
    expect(src).toMatch(/min-w-0/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/<img|CachedArtImage|Image /)
  })
})