import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("journal panel markup", () => {
  it("uses 44px tabs and does not scroll sideways", () => {
    const text = read("components/hud/journal-panel.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/grid-cols-4/)
    expect(text).toMatch(/Quests/)
    expect(text).toMatch(/Bonds/)
    expect(text).toMatch(/Places/)
    expect(text).toMatch(/Choices/)
    expect(text).toMatch(/Saved/)
    expect(text).toMatch(/Recap/)
    expect(text).toMatch(/aria-expanded/)
    expect(text).not.toMatch(/formatGenderForPortrait|lookVibe|clearly 21\+|mature|nsfw/i)
  })

  it("replaces the quest log in the drawer and the sidebar", () => {
    for (const rel of [
      "components/game/mobile-drawer-content.tsx",
      "components/game/game-sidebar.tsx",
    ]) {
      const text = read(rel)
      expect(text).toMatch(/JournalPanel/)
      expect(text).not.toMatch(/QuestLogPanel/)
    }
  })
})