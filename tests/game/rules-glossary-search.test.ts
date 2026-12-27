import { describe, expect, it } from "vitest"
import { RULES_GLOSSARY, searchGlossary } from "@/lib/game/content/rules-glossary"

describe("rules glossary search", () => {
  it("returns every entry for an empty query", () => {
    expect(searchGlossary("")).toHaveLength(RULES_GLOSSARY.length)
  })

  it("finds d20, AC, and saving throws by alias", () => {
    expect(searchGlossary("twenty-sided").map((entry) => entry.id)).toContain("d20")
    expect(searchGlossary("armor class").map((entry) => entry.id)).toContain("ac")
    expect(searchGlossary("saving throw").map((entry) => entry.id)).toContain("saving_throw")
  })

  it("requires every token to match", () => {
    expect(searchGlossary("d20 banana")).toEqual([])
  })

  it("filters by category", () => {
    const combat = searchGlossary("", { category: "combat" })
    expect(combat.every((entry) => entry.category === "combat")).toBe(true)
    expect(combat.map((entry) => entry.id)).toEqual(expect.arrayContaining(["ac", "hp"]))
  })
})
