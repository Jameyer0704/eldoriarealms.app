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

  it("keeps review on live paper-doll bust", () => {
    const flow = read("components/character-creator/creator-flow.tsx")
    expect(flow).toMatch(/variant="bust"/)
    expect(flow).toMatch(/LivePortraitPreview/)
    expect(flow).not.toMatch(/Paint portrait|Paint your portrait/i)
    expect(read("components/character/cartoon-paper-doll.tsx")).toMatch(/creatorV1PortraitPlaceholderSrc/)
    expect(read("components/character-creator/creator-flow.tsx")).toMatch(/Ability scores/)
    expect(read("components/character-creator/creator-flow.tsx")).toMatch(/label: "Class"/)
  })
})