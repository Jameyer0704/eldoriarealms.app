import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { jargonTip } from "@/lib/game/jargon-tooltips"

describe("jargon tooltips", () => {
  it("explains DC and modifier in plain language", () => {
    expect(jargonTip("DC")).toMatch(/Difficulty Class|number a roll must meet/i)
    expect(jargonTip("modifier")).toMatch(/added to|ability/i)
    expect(jargonTip("unknown-term")).toBeNull()
  })

  it("wires DC and modifier tips onto the roll banner and hero sheet", () => {
    const banner = fs.readFileSync("components/game/d20-roll-banner.tsx", "utf8")
    expect(banner).toMatch(/DndTerm|jargonTip|JargonTip/)
    expect(banner).toMatch(/DC/)
    expect(banner).toMatch(/modifier/i)

    const glossary = fs.readFileSync("components/dnd-term.tsx", "utf8")
    expect(glossary).toMatch(/modifier/)
    expect(glossary).toMatch(/DC/)

    const sheet = fs.readFileSync("components/hud/character-panel.tsx", "utf8")
    expect(sheet).toMatch(/DndTerm|JargonTip/)
    expect(sheet).toMatch(/modifier/i)
  })
})
