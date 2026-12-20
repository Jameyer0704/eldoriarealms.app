import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("header Quests routing", () => {
  it("wires GameHeader quests to the journal, not the character drawer default", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/onOpenQuests=\{openQuestJournal\}/)
    expect(board).toMatch(/setJournalTabRequest\("quests"\)/)
    expect(board).toMatch(/setJournalTabNonce/)
    expect(board).toMatch(/journalTabRequest=\{journalTabRequest\}/)
    expect(board).toMatch(/journalTabNonce=\{journalTabNonce\}/)
    const sidebar = fs.readFileSync("components/game/game-sidebar.tsx", "utf8")
    expect(sidebar).toMatch(/journalTabRequest/)
    const tabs = fs.readFileSync("components/journal/journal-tabs.tsx", "utf8")
    expect(tabs).toMatch(/requestNonce/)
  })
})
