import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("creator v1 art wiring", () => {
  it("uses ancestry cards and preset thumbs in creator flows", () => {
    expect(read("components/character-creator/advanced-flow.tsx")).toMatch(/AncestryRaceCard/)
    expect(read("components/character-creator/creator-flow.tsx")).toMatch(/ArchetypePresetThumb/)
    expect(read("components/character/cartoon-creator-panel.tsx")).toMatch(/creatorV1LineageIconSrc/)
    expect(read("components/character-portrait-preview.tsx")).toMatch(/creatorV1PortraitPlaceholderSrc/)
  })

  it("shows the chosen ancestry art on review", () => {
    const flow = read("components/character-creator/creator-flow.tsx")
    const advanced = read("components/character-creator/advanced-flow.tsx")
    expect(read("components/character-creator/ancestry-portrait.tsx")).toMatch(/aspect-\[15\/14\]/)
    expect(read("components/character-creator/ancestry-portrait.tsx")).toMatch(/object-cover object-top/)
    expect(flow).toMatch(/AncestryPortrait/)
    expect(flow).toMatch(/savedPreset\.character_race/)
    expect(advanced).toMatch(/AncestryPortrait/)
    expect(advanced).toMatch(/race=\{selectedRace\}/)
    expect(flow).not.toMatch(/Paint portrait|Paint your portrait/i)
    expect(read("components/character/cartoon-paper-doll.tsx")).toMatch(/creatorV1PortraitPlaceholderSrc/)
    expect(flow).toMatch(/Ability scores/)
    expect(flow).toMatch(/label: "Class"/)
  })

  it("uses the creator redesign grid, footer labels, and wrapping ancestry copy", () => {
    const flow = read("components/character-creator/creator-flow.tsx")
    const shell = read("components/character-creator/creator-shell.tsx")
    const ancestry = read("components/character-creator/ancestry-race-card.tsx")
    expect(flow).toMatch(/grid-cols-2/)
    expect(flow).toMatch(/lg:grid-cols-3/)
    expect(flow).toMatch(/Quick start & play/)
    expect(flow).toMatch(/Continue to appearance/)
    expect(shell).toMatch(/min-h-20/)
    expect(shell).toMatch(/lg:w-\[400px\]/)
    expect(ancestry).toMatch(/leading-\[1\.45\]/)
    expect(ancestry).not.toMatch(/line-clamp-1/)
  })
})