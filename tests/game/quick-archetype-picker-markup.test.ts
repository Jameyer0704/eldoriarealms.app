import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("quick archetype picker markup", () => {
  it("renders a tap-friendly strip without auto-submit", () => {
    const picker = read("components/character/quick-archetype-picker.tsx")
    expect(picker).toMatch(/Quick-Build Hero/)
    expect(picker).toMatch(/Surprise Me/)
    expect(picker).toMatch(/min-h-\[44px\]/)
    expect(picker).toMatch(/grid-cols-2/)
    expect(picker).not.toMatch(/overflow-x-auto/)
    expect(picker).toMatch(/min-w-0/)
    expect(picker).toMatch(/whitespace-normal/)
    expect(picker).toMatch(/pickRandomArchetype/)
    expect(picker).not.toMatch(/createCharacter|submitArchetype|CachedArtImage|<img/)
    expect(picker).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)

    const creator = read("components/character-creator.tsx")
    const advanced = read("components/character-creator/advanced-flow.tsx")
    expect(advanced.match(/onSelect=\{applyHeroArchetype\}/g)?.length).toBe(1)
    expect(creator).toMatch(/<CreatorFlow/)
    expect(creator).toMatch(/createCharacter/)
    expect(advanced).toMatch(/Advanced hero builder/)
    expect(advanced).not.toMatch(/Advanced heroine builder/)
    expect(advanced).toMatch(/Custom hero/)
    expect(advanced).toMatch(/Simple and elegant/)
  })
})