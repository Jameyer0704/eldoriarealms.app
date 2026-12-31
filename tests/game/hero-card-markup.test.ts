import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("hero card share markup", () => {
  it("shares a 1080 by 1350 png from the character sheet", () => {
    const share = read("components/game/hero-card-share.tsx")
    expect(share).toMatch(/Share Hero Card/)
    expect(share).toMatch(/min-h-\[44px\]/)
    expect(share).toMatch(/text-base/)
    expect(share).toMatch(/HERO_CARD_WIDTH/)
    expect(share).toMatch(/HERO_CARD_HEIGHT/)
    expect(share).toMatch(/heroCardSvg/)
    expect(share).toMatch(/navigator\.share/)
    expect(share).toMatch(/canShare/)
    expect(share).toMatch(/files:/)
    expect(share).toMatch(/eldoria-hero-card\.png/)
    expect(share).toMatch(/AbortError/)
    expect(share).toMatch(/Hero card saved/)
    expect(share).toMatch(/Couldn't build the card/)
    expect(share).not.toMatch(/<img|foreignObject|lookVibe|formatGender|formatAppearance|character-meta/i)
    expect(share).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    const sheet = read("components/hud/character-sheet.tsx")
    expect(sheet).toMatch(/HeroCardShare/)
    expect(sheet).toMatch(/heroCard/)
    expect(sheet.indexOf("Download story book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      const src = read(rel)
      expect(src).toMatch(/heroCard=\{heroCard\}/)
    }
    expect(read("components/game-board.tsx")).toMatch(/PlayCharacterDrawer/)
    expect(read("components/play/play-drawers.tsx")).toMatch(/CharacterPanel/)
  })
})