import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("header Quests routing", () => {
  it("opens quests from the journal drawer on the play shell", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/journal:/)
    expect(board).toMatch(/PlayJournalDrawer/)
    expect(fs.readFileSync("components/play/play-drawers.tsx", "utf8")).toMatch(/JournalQuests/)
    expect(fs.readFileSync("components/shell/game-shell.tsx", "utf8")).toMatch(/journal: "Journal"/)
  })
})
