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
    expect(picker).toMatch(/overflow-x-auto/)
    expect(picker).toMatch(/min-w-0/)
    expect(picker).toMatch(/whitespace-normal/)
    expect(picker).toMatch(/pickRandomArchetype/)
    expect(picker).not.toMatch(/createCharacter|submitArchetype|CachedArtImage|<img/)
    expect(picker).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)

    const creator = read("components/character-creator.tsx")
    expect(creator.match(/onSelect=\{applyHeroArchetype\}/g)?.length).toBe(2)
    expect(creator).toMatch(/submitArchetype\(archetype, archetype\.preset\.label, meta\)/)

    const applyStart = creator.indexOf("const applyHeroArchetype")
    const submitStart = creator.indexOf("const handleSubmit")
    expect(applyStart).toBeGreaterThan(-1)
    expect(submitStart).toBeGreaterThan(applyStart)
    const applySlice = creator.slice(applyStart, submitStart)
    expect(applySlice).not.toMatch(/createCharacter|submitArchetype/)
    expect(creator).toMatch(/createCharacter/)
    expect(creator).toMatch(/Simple and elegant/)
    expect(creator).toMatch(/Custom hero/)
  })
})