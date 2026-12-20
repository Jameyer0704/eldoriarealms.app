import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("header Quests routing", () => {
  it("wires GameHeader quests to the journal, not the character drawer default", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/onOpenQuests=\{openQuestJournal\}/)
    expect(board).toMatch(/setJournalTabRequest\("quests"\)/)
    expect(board).toMatch(/journalTabRequest=\{journalTabRequest\}/)
    const sidebar = fs.readFileSync("components/game/game-sidebar.tsx", "utf8")
    expect(sidebar).toMatch(/journalTabRequest/)
  })
})
