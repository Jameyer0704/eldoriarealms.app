import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("character sheet markup", () => {
  it("uses the portrait component, 44px gear actions, and a story download", () => {
    const src = read("components/hud/character-sheet.tsx")
    expect(src).toMatch(/HeroPortrait/)
    expect(src).toMatch(/MilestonesStrip/)
    expect(src).toMatch(/CharacterPanel/)
    expect(src).toMatch(/Download story book/)
    expect(src).toMatch(/\/api\/game\/\$\{sessionId\}\/export/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).not.toMatch(/<img|prompt/i)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/w-\[6\d\dpx\]|min-w-\[4\d\dpx\]/)
  })

  it("raises inventory actions and threads the sheet through both shells", () => {
    const inventory = read("components/hud/inventory-panel.tsx")
    expect(inventory).toMatch(/min-h-11/)
    expect(inventory).not.toMatch(/className="h-5 px-1/)
    const drawer = read("components/game/mobile-drawer-content.tsx")
    const sidebar = read("components/game/game-sidebar.tsx")
    expect(drawer).toMatch(/CharacterSheet/)
    expect(sidebar).toMatch(/CharacterSheet/)
    expect(sidebar).toMatch(/gold=\{currentPlayer\.gold\}/)
    const panel = read("components/hud/character-panel.tsx")
    expect(panel).toMatch(/min-h-11/)
  })
})
